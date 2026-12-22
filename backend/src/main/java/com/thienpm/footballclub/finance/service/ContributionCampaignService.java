package com.thienpm.footballclub.finance.service;

import com.thienpm.footballclub.audit.dto.AuditTargetSnapshot;
import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.service.AuditRecordService;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.common.util.PaginationHelper;
import com.thienpm.footballclub.common.util.UniqueConstraintViolations;
import com.thienpm.footballclub.finance.constant.FinanceConstraints;
import com.thienpm.footballclub.finance.dto.campaign.*;
import com.thienpm.footballclub.finance.entity.Contribution;
import com.thienpm.footballclub.finance.entity.ContributionCampaign;
import com.thienpm.footballclub.finance.entity.Payment;
import com.thienpm.footballclub.finance.enums.campaign.CampaignStatus;
import com.thienpm.footballclub.finance.enums.campaign.CampaignType;
import com.thienpm.footballclub.finance.enums.contribution.CampaignContributionStatus;
import com.thienpm.footballclub.finance.enums.contribution.ContributionStatus;
import com.thienpm.footballclub.finance.enums.payment.PaymentMethod;
import com.thienpm.footballclub.finance.enums.payment.PaymentStatus;
import com.thienpm.footballclub.finance.repository.CampaignMemberRepository;
import com.thienpm.footballclub.finance.repository.ContributionCampaignRepository;
import com.thienpm.footballclub.finance.repository.ContributionRepository;
import com.thienpm.footballclub.finance.repository.PaymentRepository;
import com.thienpm.footballclub.finance.specification.ContributionCampaignSpecification;
import com.thienpm.footballclub.membership.entity.Membership;
import com.thienpm.footballclub.membership.enums.MembershipStatus;
import com.thienpm.footballclub.membership.repository.MembershipRepository;
import com.thienpm.footballclub.notification.enums.NotificationResourceType;
import com.thienpm.footballclub.notification.enums.NotificationType;
import com.thienpm.footballclub.notification.service.NotificationService;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.support.AvatarUrlResolver;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ContributionCampaignService {
    private final NotificationService notificationService;
    private final AuditRecordService auditRecordService;

    private final ContributionCampaignRepository contributionCampaignRepository;
    private final MembershipRepository membershipRepository;
    private final CampaignMemberRepository campaignMemberRepository;
    private final ContributionRepository contributionRepository;
    private final PaymentRepository paymentRepository;

    private final AvatarUrlResolver avatarUrlResolver;
    private final FinanceAccessPolicy accessPolicy;

    private static final Set<String> CAMPAIGN_SORT_FIELDS = Set.of(
            "id",
            "createdAt",
            "name",
            "startAt",
            "endAt",
            "status",
            "campaignType",
            "periodYear",
            "periodMonth"
    );

    private static final Set<String> CAMPAIGN_MEMBER_SORT_FIELDS =
            Set.of("user.displayName");

    @Transactional
    public ContributionCampaignResponse createContributionCampaign(
            Long userId,
            CreateContributionCampaignRequest request
    ) {
        // 1. Lấy người dùng và kiểm tra quyền trực tiếp từ database
        User manager = accessPolicy.requireManager(userId);

        // 2. Validate request
        validateCampaignRequest(
                request.campaignType(),
                request.periodMonth(),
                request.periodYear(),
                request.startAt(),
                request.endAt()
        );

        // 3. Tạo Contribution Campaign
        ContributionCampaign campaign = new ContributionCampaign();
        campaign.setCreatedBy(manager);
        campaign.setName(request.name().trim());
        campaign.setDescription(normalizeDescription(request.description()));
        campaign.setCampaignType(request.campaignType());
        campaign.setPeriodMonth(request.periodMonth());
        campaign.setPeriodYear(request.periodYear());
        campaign.setStatus(CampaignStatus.DRAFT);
        campaign.setStartAt(request.startAt());
        campaign.setEndAt(request.endAt());

        // 4. Lưu xuống database saveAndFlush giúp kiểm tra unique constraint ngay tại đây.
        try {
            contributionCampaignRepository.saveAndFlush(campaign);
        } catch (DataIntegrityViolationException ex) {
            if (UniqueConstraintViolations.isViolationOf(
                    ex, FinanceConstraints.UK_CAMPAIGNS_MONTHLY_PERIOD)) {
                log.warn("[CAMPAIGN] Trùng kỳ đóng quỹ tháng. managerId={}, month={}, year={}",
                        userId, request.periodMonth(), request.periodYear());
                throw new BusinessException(
                        BusinessErrorCode.CAMPAIGN_MONTH_ALREADY_EXISTS
                );
            }

            throw ex;
        }

        // 5. Ghi audit
        auditRecordService.record(
                manager,
                AuditAction.CONTRIBUTION_CAMPAIGN_CREATED,
                AuditTargetType.CONTRIBUTION_CAMPAIGN,
                campaign.getId(),
                new AuditTargetSnapshot(
                        campaign.getName(),
                        null,
                        campaign.getStatus().name()
                ),
                null,
                Map.of(
                        "name", campaign.getName(),
                        "campaignType", campaign.getCampaignType().name(),
                        "status", campaign.getStatus().name()
                )
        );

        log.info("[CAMPAIGN] Tạo đợt đóng góp. campaignId={}, managerId={}, type={}, name={}",
                campaign.getId(), userId, campaign.getCampaignType(), campaign.getName());

        return toContributionCampaignResponse(campaign);
    }

    @Transactional(readOnly = true)
    public Page<ContributionCampaignResponse> getMemberCampaigns(
            Long userId,
            ContributionCampaignFilterRequest request
    ) {
        Membership membership = accessPolicy.requireActiveMembership(userId);

        Pageable pageable = PaginationHelper.toPageable(
                request,
                CAMPAIGN_SORT_FIELDS
        );

        Specification<ContributionCampaign> specification =
                ContributionCampaignSpecification.filter(
                        request,
                        false,
                        membership.getJoinedAt()
                );

        return contributionCampaignRepository
                .findAll(specification, pageable)
                .map(this::toContributionCampaignResponse);
    }

    @Transactional(readOnly = true)
    public Page<ContributionCampaignResponse> getManagerCampaigns(
            ContributionCampaignFilterRequest request
    ) {

        Pageable pageable = PaginationHelper.toPageable(
                request,
                CAMPAIGN_SORT_FIELDS
        );

        Specification<ContributionCampaign> specification =
                ContributionCampaignSpecification.filter(
                        request,
                        true,
                        null
                );

        return contributionCampaignRepository
                .findAll(specification, pageable)
                .map(this::toContributionCampaignResponse);
    }

    @Transactional(readOnly = true)
    public ContributionCampaignDetailResponse getMemberCampaignDetail(
            Long userId,
            Long campaignId
    ) {
        Membership membership = accessPolicy.requireActiveMembership(userId);

        ContributionCampaign campaign = contributionCampaignRepository
                .findWithUserById(campaignId)
                .orElseThrow(() ->
                        new BusinessException(
                                BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_FOUND
                        )
                );

        validateMemberCampaignViewPermission(
                campaign,
                membership.getJoinedAt()
        );

        return toContributionCampaignDetailResponse(campaign);
    }

    @Transactional(readOnly = true)
    public ContributionCampaignDetailResponse getManagerCampaignDetail(
            Long campaignId
    ) {

        ContributionCampaign campaign = contributionCampaignRepository
                .findWithUserById(campaignId)
                .orElseThrow(() ->
                        new BusinessException(
                                BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_FOUND
                        )
                );

        return toContributionCampaignDetailResponse(campaign);
    }

    @Transactional
    public ContributionCampaignResponse updateContributionCampaign(
            Long userId,
            Long campaignId,
            UpdateContributionCampaignRequest request
    ) {
        // 1. Kiểm tra người thực hiện
        User manager = accessPolicy.requireManager(userId);

        // 2. Tìm campaign
        ContributionCampaign campaign = contributionCampaignRepository
                .findById(campaignId)
                .orElseThrow(() ->
                        new BusinessException(
                                BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_FOUND
                        )
                );

        // 3. Chỉ cho phép cập nhật campaign DRAFT
        if (campaign.getStatus() != CampaignStatus.DRAFT) {
            throw new BusinessException(
                    BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_EDITABLE
            );
        }

        // 5. Validate request
        validateCampaignRequest(
                request.campaignType(),
                request.periodMonth(),
                request.periodYear(),
                request.startAt(),
                request.endAt()
        );

        Map<String, Object> changes = new LinkedHashMap<>();

        addChange(changes, "name", campaign.getName(), request.name().trim());

        addChange(
                changes,
                "description",
                campaign.getDescription(),
                normalizeDescription(request.description())
        );

        addChange(
                changes,
                "campaignType",
                campaign.getCampaignType(),
                request.campaignType()
        );

        addChange(
                changes,
                "periodMonth",
                campaign.getPeriodMonth(),
                request.periodMonth()
        );

        addChange(
                changes,
                "periodYear",
                campaign.getPeriodYear(),
                request.periodYear()
        );

        addChange(
                changes,
                "startAt",
                campaign.getStartAt(),
                request.startAt()
        );

        addChange(
                changes,
                "endAt",
                campaign.getEndAt(),
                request.endAt()
        );

        // 6. Cập nhật thông tin
        campaign.setName(request.name().trim());
        campaign.setDescription(normalizeDescription(request.description()));
        campaign.setCampaignType(request.campaignType());
        campaign.setPeriodMonth(request.periodMonth());
        campaign.setPeriodYear(request.periodYear());
        campaign.setStartAt(request.startAt());
        campaign.setEndAt(request.endAt());

        // 7. Lưu và xử lý trùng kỳ đóng quỹ
        try {
            ContributionCampaign updatedCampaign =
                    contributionCampaignRepository.saveAndFlush(campaign);

            if (!changes.isEmpty()) {
                auditRecordService.record(
                        manager,
                        AuditAction.CONTRIBUTION_CAMPAIGN_UPDATED,
                        AuditTargetType.CONTRIBUTION_CAMPAIGN,
                        updatedCampaign.getId(),
                        new AuditTargetSnapshot(
                                updatedCampaign.getName(),
                                null,
                                updatedCampaign.getStatus().name()
                        ),
                        null,
                        changes
                );

                log.info("[CAMPAIGN] Cập nhật đợt đóng góp. campaignId={}, managerId={}, changedFields={}",
                        updatedCampaign.getId(), userId, changes.keySet());
            }

            return toContributionCampaignResponse(updatedCampaign);

        } catch (DataIntegrityViolationException ex) {
            if (UniqueConstraintViolations.isViolationOf(
                    ex, FinanceConstraints.UK_CAMPAIGNS_MONTHLY_PERIOD)) {
                log.warn("[CAMPAIGN] Trùng kỳ đóng quỹ tháng. managerId={}, month={}, year={}",
                        userId, request.periodMonth(), request.periodYear());
                throw new BusinessException(
                        BusinessErrorCode.CAMPAIGN_MONTH_ALREADY_EXISTS
                );
            }

            throw ex;
        }
    }

    @Transactional
    public void openContributionCampaign(
            Long userId,
            Long campaignId
    ) {
        // 1. Kiểm tra người thực hiện
        User manager = accessPolicy.requireManager(userId);

        // 2. Tìm campaign và lock để tránh cập nhật đồng thời
        ContributionCampaign campaign = contributionCampaignRepository
                .findByIdForUpdate(campaignId)
                .orElseThrow(() ->
                        new BusinessException(
                                BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_FOUND
                        )
                );

        // 3. Chỉ cho phép mở campaign DRAFT
        if (campaign.getStatus() != CampaignStatus.DRAFT) {
            throw new BusinessException(
                    BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_OPENABLE
            );
        }

        CampaignStatus oldStatus = campaign.getStatus();

        // 4. Mở campaign
        campaign.setStatus(CampaignStatus.ACTIVE);

        auditRecordService.record(
                manager,
                AuditAction.CONTRIBUTION_CAMPAIGN_OPENED,
                AuditTargetType.CONTRIBUTION_CAMPAIGN,
                campaign.getId(),
                new AuditTargetSnapshot(
                        campaign.getName(),
                        null,
                        campaign.getStatus().name()
                ),
                null,
                Map.of(
                        "status",
                        Map.of(
                                "before", oldStatus.name(),
                                "after", CampaignStatus.ACTIVE.name()
                        )
                )
        );

        log.info("[CAMPAIGN] Mở đợt đóng góp. campaignId={}, managerId={}", campaign.getId(), userId);

        // 5. Lấy danh sách thành viên đang hoạt động
        List<User> members = membershipRepository
                .findAllWithUserByStatus(MembershipStatus.ACTIVE)
                .stream()
                .map(Membership::getUser)
                .filter(member -> !Objects.equals(member.getId(), userId))
                .toList();

        // 6. Tạo thông báo
        notificationService.createNotifications(
                members,
                manager,
                NotificationType.OPEN_CONTRIBUTION_CAMPAIGN,
                "Đợt đóng góp mới",
                manager.getDisplayName() + " đã mở đợt đóng góp mới.",
                NotificationResourceType.CONTRIBUTION_CAMPAIGN,
                campaign.getId()
        );
    }

    @Transactional
    public void closeContributionCampaign(
            Long userId,
            Long campaignId
    ) {
        // 1. Kiểm tra người thực hiện
        User manager = accessPolicy.requireManager(userId);

        // 2. Tìm campaign và lock để tránh cập nhật đồng thời
        ContributionCampaign campaign = contributionCampaignRepository
                .findByIdForUpdate(campaignId)
                .orElseThrow(() ->
                        new BusinessException(
                                BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_FOUND
                        )
                );

        // 3. Chỉ cho phép đóng campaign ACTIVE
        if (campaign.getStatus() != CampaignStatus.ACTIVE) {
            throw new BusinessException(
                    BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_CLOSABLE
            );
        }

        CampaignStatus oldStatus = campaign.getStatus();

        // 4. Close campaign
        campaign.setStatus(CampaignStatus.CLOSED);

        auditRecordService.record(
                manager,
                AuditAction.CONTRIBUTION_CAMPAIGN_CLOSED,
                AuditTargetType.CONTRIBUTION_CAMPAIGN,
                campaign.getId(),
                new AuditTargetSnapshot(
                        campaign.getName(),
                        null,
                        campaign.getStatus().name()
                ),
                null,
                Map.of(
                        "status",
                        Map.of(
                                "before", oldStatus.name(),
                                "after", CampaignStatus.CLOSED.name()
                        )
                )
        );

        log.info("[CAMPAIGN] Đóng đợt đóng góp. campaignId={}, managerId={}", campaign.getId(), userId);

        // 5. Lấy danh sách thành viên đang hoạt động
        List<User> members = membershipRepository
                .findAllWithUserByStatus(MembershipStatus.ACTIVE)
                .stream()
                .map(Membership::getUser)
                .filter(member -> !Objects.equals(member.getId(), userId))
                .toList();

        // 6. Tạo thông báo
        notificationService.createNotifications(
                members,
                manager,
                NotificationType.CLOSE_CONTRIBUTION_CAMPAIGN,
                "Đợt đóng góp đã đóng",
                manager.getDisplayName() + " đã đóng đợt đóng góp.",
                NotificationResourceType.CONTRIBUTION_CAMPAIGN,
                campaign.getId()
        );
    }

    @Transactional
    public void cancelContributionCampaign(
            Long userId,
            Long campaignId,
            CancelContributionCampaignRequest request
    ) {
        // 1. Kiểm tra người thực hiện
        User manager = accessPolicy.requireManager(userId);

        // 2. Tìm campaign và lock để tránh cập nhật đồng thời
        ContributionCampaign campaign = contributionCampaignRepository
                .findByIdForUpdate(campaignId)
                .orElseThrow(() ->
                        new BusinessException(
                                BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_FOUND
                        )
                );

        // 3. Chỉ cho phép cancel campaign ACTIVE, DRAFT
        if (campaign.getStatus() == CampaignStatus.CLOSED
                || campaign.getStatus() == CampaignStatus.CANCELLED) {
            throw new BusinessException(
                    BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_CANCELLABLE
            );
        }

        CampaignStatus oldStatus = campaign.getStatus();

        // 4. Cancel campaign
        campaign.setStatus(CampaignStatus.CANCELLED);
        campaign.setCancelReason(request.reason().trim());

        auditRecordService.record(
                manager,
                AuditAction.CONTRIBUTION_CAMPAIGN_CANCELLED,
                AuditTargetType.CONTRIBUTION_CAMPAIGN,
                campaign.getId(),
                new AuditTargetSnapshot(
                        campaign.getName(),
                        null,
                        campaign.getStatus().name()
                ),
                campaign.getCancelReason(),
                Map.of(
                        "status",
                        Map.of(
                                "before", oldStatus.name(),
                                "after", CampaignStatus.CANCELLED.name()
                        )
                )
        );

        log.warn("[CAMPAIGN] Hủy đợt đóng góp. campaignId={}, managerId={}, previousStatus={}, reason={}",
                campaign.getId(), userId, oldStatus, campaign.getCancelReason());

        // 5. Chỉ thông báo khi đợt đã từng mở (thành viên đã thấy). Đợt nháp bị ẩn với thành viên.
        if (oldStatus != CampaignStatus.ACTIVE) {
            return;
        }

        List<User> members = membershipRepository
                .findAllWithUserByStatus(MembershipStatus.ACTIVE)
                .stream()
                .map(Membership::getUser)
                .filter(member -> !Objects.equals(member.getId(), userId))
                .toList();

        // 6. Tạo thông báo
        notificationService.createNotifications(
                members,
                manager,
                NotificationType.CANCEL_CONTRIBUTION_CAMPAIGN,
                "Đợt đóng góp đã hủy",
                manager.getDisplayName() + " đã hủy đợt đóng góp.",
                NotificationResourceType.CONTRIBUTION_CAMPAIGN,
                campaign.getId()
        );
    }

    @Transactional(readOnly = true)
    public Page<CampaignMemberContributionResponse> getCampaignMembers(
            Long userId,
            Long campaignId,
            CampaignMemberFilterRequest request
    ) {
        // 1. Xác định người truy cập bằng dữ liệu trong database.
        User requester = accessPolicy.requireUser(userId);
        boolean isManager = accessPolicy.isClubManager(requester);

        Membership membership = isManager
                ? null
                : accessPolicy.requireActiveMembership(userId);

        // 2. Kiểm tra campaign tồn tại và quyền xem.
        ContributionCampaign campaign = contributionCampaignRepository
                .findById(campaignId)
                .orElseThrow(() ->
                        new BusinessException(
                                BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_FOUND
                        )
                );

        if (!isManager) {
            validateMemberCampaignViewPermission(
                    campaign,
                    membership.getJoinedAt()
            );
        }

        // 3. Tạo Pageable.
        Pageable pageable = PaginationHelper.toPageable(
                request,
                CAMPAIGN_MEMBER_SORT_FIELDS
        );

        String keyword = request.getKeyword();

        if (keyword != null) {
            keyword = keyword.trim();

            if (keyword.isBlank()) {
                keyword = null;
            }
        }

        // 4. Lấy trang thành viên, đã áp dụng filter ở database.
        Page<Membership> memberPage = campaignMemberRepository.findCampaignMembers(
                campaignId,
                MembershipStatus.ACTIVE,
                keyword,
                request.getStatus() == null
                        ? null
                        : request.getStatus().name(),
                pageable
        );

        List<Long> memberIds = memberPage.getContent()
                .stream()
                .map(m -> m.getUser().getId())
                .toList();

        // 5. Lấy Contribution của các thành viên trong trang.
        List<Contribution> contributions = memberIds.isEmpty()
                ? List.of()
                : contributionRepository
                .findAllByCampaign_IdAndContributor_IdIn(
                        campaignId,
                        memberIds
                );

        Map<Long, Contribution> contributionByMemberId = contributions.stream()
                .collect(Collectors.toMap(
                        c -> c.getContributor().getId(),
                        Function.identity()
                ));

        // 6. Lấy Payment cần thiết của các Contribution vừa tìm được.
        Map<Long, Payment> paymentByContributionId = new HashMap<>();


        if (!contributions.isEmpty()) {
            List<Long> contributionIds = contributions.stream()
                    .map(Contribution::getId)
                    .toList();

            List<Payment> payments =
                    paymentRepository.findCampaignMemberPayments(contributionIds);

            for (Payment payment : payments) {
                Long contributionId = payment.getContribution().getId();

                if (payment.getStatus() == PaymentStatus.PENDING
                        && payment.getPaymentMethod() == PaymentMethod.CASH) {

                    paymentByContributionId.put(contributionId, payment);

                } else if (payment.getStatus() == PaymentStatus.SUCCEEDED) {

                    paymentByContributionId.put(contributionId, payment);
                }
            }
        }

        // 7. Ghép dữ liệu.
        return memberPage.map(member -> {
            User user = member.getUser();

            Contribution contribution = contributionByMemberId.get(user.getId());

            return toCampaignMemberContributionResponse(
                    user,
                    contribution,
                    contribution == null
                            ? null
                            : paymentByContributionId.get(contribution.getId())
            );
        });
    }

    private void validateCampaignRequest(
            CampaignType campaignType,
            Integer periodMonth,
            Integer periodYear,
            LocalDateTime startAt,
            LocalDateTime endAt
    ) {
        if (campaignType == CampaignType.MONTHLY) {
            if (periodMonth == null || periodYear == null) {
                throw new BusinessException(
                        BusinessErrorCode.INVALID_CAMPAIGN_PERIOD
                );
            }
        } else if (campaignType == CampaignType.SUPPLEMENTARY) {
            if (periodMonth != null || periodYear != null) {
                throw new BusinessException(
                        BusinessErrorCode.INVALID_CAMPAIGN_PERIOD
                );
            }
        }

        if (endAt != null && endAt.isBefore(startAt)) {
            throw new BusinessException(
                    BusinessErrorCode.INVALID_END_AT
            );
        }
    }

    private String normalizeDescription(String description) {
        if (description == null || description.isBlank()) {
            return null;
        }

        return description.trim();
    }

    private void validateMemberCampaignViewPermission(
            ContributionCampaign campaign,
            LocalDateTime joinedAt
    ) {
        if (campaign.getStatus() == CampaignStatus.DRAFT) {
            throw new BusinessException(BusinessErrorCode.FORBIDDEN);
        }

        if (campaign.getStatus() == CampaignStatus.CLOSED
                || campaign.getStatus() == CampaignStatus.CANCELLED) {

            if (campaign.getUpdatedAt().isBefore(joinedAt)) {
                throw new BusinessException(BusinessErrorCode.FORBIDDEN);
            }
        }
    }

    private ContributionCampaignResponse toContributionCampaignResponse(ContributionCampaign campaign) {
        return new ContributionCampaignResponse(
                campaign.getId(),
                campaign.getName(),
                campaign.getDescription(),
                campaign.getCampaignType(),
                campaign.getPeriodMonth(),
                campaign.getPeriodYear(),
                campaign.getStatus(),
                campaign.getStartAt(),
                campaign.getEndAt()
        );
    }

    private ContributionCampaignDetailResponse toContributionCampaignDetailResponse(ContributionCampaign campaign) {
        return new ContributionCampaignDetailResponse(
                campaign.getId(),
                campaign.getName(),
                campaign.getDescription(),
                campaign.getCampaignType(),
                campaign.getPeriodMonth(),
                campaign.getPeriodYear(),
                campaign.getStatus(),
                campaign.getStartAt(),
                campaign.getEndAt(),
                toCampaignCreatorResponse(campaign.getCreatedBy()),
                campaign.getCreatedAt(),
                campaign.getUpdatedAt()
        );
    }

    private CampaignCreatorResponse toCampaignCreatorResponse(User user) {
        return new CampaignCreatorResponse(
                user.getId(),
                user.getDisplayName(),
                avatarUrlResolver.resolve(user)
        );
    }

    private CampaignMemberContributionResponse toCampaignMemberContributionResponse(
            User user,
            Contribution contribution,
            Payment payment
    ) {
        if (contribution == null) {
            return new CampaignMemberContributionResponse(
                    user.getId(),
                    user.getDisplayName(),
                    avatarUrlResolver.resolve(user),
                    null,
                    null,
                    CampaignContributionStatus.NOT_CREATED,
                    null,
                    null,
                    null
            );
        }

        if (contribution.getStatus() == ContributionStatus.CONFIRMED) {
            if (payment == null) {
                // Dữ liệu lệch (ví dụ sửa tay DB): vẫn hiển thị đã đóng thay vì làm hỏng cả danh sách.
                log.warn("[CAMPAIGN] Khoản đóng đã CONFIRMED nhưng không có payment SUCCEEDED. contributionId={}",
                        contribution.getId());
            }

            return new CampaignMemberContributionResponse(
                    user.getId(),
                    user.getDisplayName(),
                    avatarUrlResolver.resolve(user),
                    contribution.getId(),
                    contribution.getAmount(),
                    CampaignContributionStatus.PAID,
                    payment != null ? payment.getId() : null,
                    payment != null ? payment.getPaymentMethod() : null,
                    payment != null ? payment.getConfirmedAt() : contribution.getConfirmedAt()
            );
        }

        if (contribution.getStatus() == ContributionStatus.PENDING
                && payment != null
                && payment.getStatus() == PaymentStatus.PENDING
                && payment.getPaymentMethod() == PaymentMethod.CASH) {

            return new CampaignMemberContributionResponse(
                    user.getId(),
                    user.getDisplayName(),
                    avatarUrlResolver.resolve(user),
                    contribution.getId(),
                    contribution.getAmount(),
                    CampaignContributionStatus.AWAITING_CONFIRMATION,
                    payment.getId(),
                    PaymentMethod.CASH,
                    null
            );
        }

        return new CampaignMemberContributionResponse(
                user.getId(),
                user.getDisplayName(),
                avatarUrlResolver.resolve(user),
                contribution.getId(),
                contribution.getAmount(),
                CampaignContributionStatus.UNPAID,
                null,
                null,
                null
        );
    }

    private void addChange(
            Map<String, Object> changes,
            String field,
            Object oldValue,
            Object newValue
    ) {
        if (!Objects.equals(oldValue, newValue)) {
            Map<String, Object> valueChange = new LinkedHashMap<>();
            valueChange.put("before", oldValue);
            valueChange.put("after", newValue);

            changes.put(field, valueChange);
        }
    }
}
