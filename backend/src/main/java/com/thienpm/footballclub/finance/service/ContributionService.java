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
import com.thienpm.footballclub.finance.dto.contribution.*;
import com.thienpm.footballclub.finance.entity.Contribution;
import com.thienpm.footballclub.finance.entity.ContributionCampaign;
import com.thienpm.footballclub.finance.enums.campaign.CampaignStatus;
import com.thienpm.footballclub.finance.enums.contribution.ContributionStatus;
import com.thienpm.footballclub.finance.enums.contribution.ContributionType;
import com.thienpm.footballclub.finance.repository.ContributionCampaignRepository;
import com.thienpm.footballclub.finance.repository.ContributionRepository;
import com.thienpm.footballclub.finance.specification.ContributionSpecification;
import com.thienpm.footballclub.user.entity.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
public class ContributionService {
    private final ContributionRepository contributionRepository;
    private final ContributionCampaignRepository contributionCampaignRepository;

    private final AuditRecordService auditRecordService;
    private final PaymentService paymentService;

    private final FinanceAccessPolicy accessPolicy;

    private static final Set<String> CONTRIBUTION_SORT_FIELDS = Set.of(
            "id",
            "createdAt"
    );

    @Transactional
    public ContributionResponse createContribution(Long userId, CreateContributionRequest request) {

        // 1. Kiểm tra quyền user
        User member = accessPolicy.requireActiveMember(userId);

        // 2. Kiểm tra đọt đóng có đang active không
        ContributionCampaign campaign = contributionCampaignRepository.findById(request.campaignId())
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_FOUND));

        if(campaign.getStatus() != CampaignStatus.ACTIVE) {
            log.warn("[CONTRIBUTION] Tạo khoản đóng bị từ chối: đợt không ACTIVE. campaignId={}, campaignStatus={}, userId={}",
                    campaign.getId(), campaign.getStatus(), userId);
            throw new BusinessException(BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_ACTIVE);
        }

        // 3. Tạo khoản đóng
        Contribution contribution  = new Contribution();
        contribution.setCampaign(campaign);
        contribution.setContributor(member);
        contribution.setCreatedBy(member);
        contribution.setContributionType(ContributionType.NORMAL);
        contribution.setAmount(request.amount());
        contribution.setStatus(ContributionStatus.PENDING);
        contribution.setNote(normalizeNote(request.note()));

        // 4. Lưu xuống database saveAndFlush giúp kiểm tra unique constraint ngay tại đây.
        try {
            contributionRepository.saveAndFlush(contribution);
        } catch (DataIntegrityViolationException ex) {
            if (UniqueConstraintViolations.isViolationOf(
                    ex, FinanceConstraints.UK_CONTRIBUTION_CAMPAIGN_CONTRIBUTOR)) {
                log.warn("[CONTRIBUTION] Tạo khoản đóng bị trùng. campaignId={}, userId={}", request.campaignId(), userId);
                throw new BusinessException(
                        BusinessErrorCode.CONTRIBUTION_ALREADY_EXISTS
                );
            }

            throw ex;
        }

        // 5. Tạo audit
        auditRecordService.record(
                member,
                AuditAction.CONTRIBUTION_CREATED,
                AuditTargetType.CONTRIBUTION,
                contribution.getId(),
                new AuditTargetSnapshot(
                        campaign.getName(),
                        member.getEmail(),
                        contribution.getStatus().name()
                ),
                null,
                Map.of(
                        "campaignId", campaign.getId(),
                        "campaignName", campaign.getName(),
                        "campaignType", campaign.getCampaignType().name(),
                        "amount", contribution.getAmount(),
                        "note", normalizeNote(contribution.getNote()) == null
                                ? ""
                                : normalizeNote(contribution.getNote())
                )
        );

        log.info("[CONTRIBUTION] Tạo khoản đóng. contributionId={}, campaignId={}, userId={}, amount={}",
                contribution.getId(), campaign.getId(), userId, contribution.getAmount());

        return toContributionResponse(contribution);

    }

    @Transactional(readOnly = true)
    public Page<ContributionResponse> getContributions(
            Long userId,
            ContributionFilterRequest request
    ) {
        accessPolicy.requireActiveMember(userId);

        Pageable pageable = PaginationHelper.toPageable(
                request,
                CONTRIBUTION_SORT_FIELDS
        );

        Specification<Contribution> specification = ContributionSpecification.filter(userId, request);

        return contributionRepository
                .findAll(specification, pageable)
                .map(this::toContributionResponse);
    }

    @Transactional(readOnly = true)
    public ContributionResponse getContributionDetail(
            Long userId,
            Long contributionId
    ) {
        accessPolicy.requireActiveMember(userId);

        Contribution contribution = contributionRepository.findWithDetailsById(contributionId)
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.CONTRIBUTION_NOT_FOUND));

        if (contribution.getContributor() == null
                || !contribution.getContributor().getId().equals(userId)) {
            throw new BusinessException(BusinessErrorCode.FORBIDDEN);
        }

        return toContributionResponse(contribution);
    }

    @Transactional
    public ContributionResponse updateContribution(
            Long userId,
            Long contributionId,
            UpdateContributionRequest request
    ) {
        accessPolicy.requireActiveMember(userId);

        Contribution contribution = contributionRepository
                .findWithDetailsByIdForUpdate(contributionId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.CONTRIBUTION_NOT_FOUND
                ));

        User contributor = contribution.getContributor();

        if (contributor == null || !contributor.getId().equals(userId)) {
            throw new BusinessException(BusinessErrorCode.FORBIDDEN);
        }

        if (contribution.getStatus() != ContributionStatus.PENDING) {
            log.warn("[CONTRIBUTION] Sửa khoản đóng bị từ chối: không còn PENDING. contributionId={}, userId={}, status={}",
                    contributionId, userId, contribution.getStatus());
            throw new BusinessException(BusinessErrorCode.CONTRIBUTION_NOT_PENDING);
        }

        if (contribution.getCampaign() == null
                || contribution.getCampaign().getStatus() != CampaignStatus.ACTIVE) {
            log.warn("[CONTRIBUTION] Sửa khoản đóng bị từ chối: đợt không ACTIVE. contributionId={}, userId={}",
                    contributionId, userId);
            throw new BusinessException(
                    BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_ACTIVE
            );
        }

        Long oldAmount = contribution.getAmount();
        Long newAmount = request.amount();
        String oldNote = contribution.getNote();
        String newNote = normalizeNote(request.note());

        boolean amountChanged = !oldAmount.equals(newAmount);
        boolean noteChanged = !Objects.equals(oldNote, newNote);

        if (!amountChanged && !noteChanged) {
            return toContributionResponse(contribution);
        }

        if (amountChanged && paymentService.hasPendingPayment(contributionId)) {
            log.warn("[CONTRIBUTION] Sửa số tiền bị từ chối: còn payment PENDING. contributionId={}, userId={}",
                    contributionId, userId);
            throw new BusinessException(
                    BusinessErrorCode.CONTRIBUTION_HAS_PENDING_PAYMENT
            );
        }

        Map<String, Object> changes = new LinkedHashMap<>();

        if (amountChanged) {
            contribution.setAmount(newAmount);
            changes.put("amount", Map.of(
                    "before", oldAmount,
                    "after", newAmount
            ));
        }

        if (noteChanged) {
            contribution.setNote(newNote);
            changes.put("note", Map.of(
                    "before", oldNote == null ? "" : oldNote,
                    "after", newNote == null ? "" : newNote
            ));
        }

        auditRecordService.record(
                contributor,
                AuditAction.CONTRIBUTION_UPDATED,
                AuditTargetType.CONTRIBUTION,
                contribution.getId(),
                new AuditTargetSnapshot(
                        contribution.getCampaign().getName(),
                        contributor.getEmail(),
                        contribution.getStatus().name()
                ),
                null,
                changes
        );

        log.info("[CONTRIBUTION] Sửa khoản đóng. contributionId={}, userId={}, changedFields={}",
                contribution.getId(), userId, changes.keySet());

        return toContributionResponse(contribution);
    }

    @Transactional
    public void reOpenContribution(
            Long userId,
            Long contributionId
    ) {
        accessPolicy.requireActiveMember(userId);

        Contribution contribution = contributionRepository
                .findWithDetailsByIdForUpdate(contributionId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.CONTRIBUTION_NOT_FOUND
                ));

        User contributor = contribution.getContributor();

        if (contributor == null || !contributor.getId().equals(userId)) {
            throw new BusinessException(BusinessErrorCode.FORBIDDEN);
        }

        if (contribution.getStatus() != ContributionStatus.CANCELLED) {
            throw new BusinessException(
                    BusinessErrorCode.CONTRIBUTION_NOT_REOPENABLE
            );
        }

        if (contribution.getCampaign() == null
                || contribution.getCampaign().getStatus() != CampaignStatus.ACTIVE) {
            throw new BusinessException(
                    BusinessErrorCode.CONTRIBUTION_CAMPAIGN_NOT_ACTIVE
            );
        }

        contribution.setStatus(ContributionStatus.PENDING);
        contribution.setCancellationReason(null);

        auditRecordService.record(
                contributor,
                AuditAction.CONTRIBUTION_REOPENED,
                AuditTargetType.CONTRIBUTION,
                contribution.getId(),
                new AuditTargetSnapshot(
                        contribution.getCampaign().getName(),
                        contributor.getEmail(),
                        ContributionStatus.PENDING.name()
                ),
                null,
                Map.of(
                        "status",
                        Map.of(
                                "before", ContributionStatus.CANCELLED.name(),
                                "after", ContributionStatus.PENDING.name()
                        )
                )
        );
        log.info("[CONTRIBUTION] Mở lại khoản đóng. contributionId={}, userId={}", contribution.getId(), userId);
    }

    @Transactional
    public void cancelContribution(
            Long userId,
            Long contributionId,
            CancelContributionRequest request
    ) {
        accessPolicy.requireActiveMember(userId);

        Contribution contribution = contributionRepository
                .findWithDetailsByIdForUpdate(contributionId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.CONTRIBUTION_NOT_FOUND
                ));

        User contributor = contribution.getContributor();

        if (contributor == null || !contributor.getId().equals(userId)) {
            throw new BusinessException(BusinessErrorCode.FORBIDDEN);
        }

        if (contribution.getStatus() != ContributionStatus.PENDING) {
            throw new BusinessException(
                    BusinessErrorCode.CONTRIBUTION_NOT_CANCELLABLE
            );
        }

        if (paymentService.hasPendingPayment(contributionId)) {
            log.warn("[CONTRIBUTION] Hủy khoản đóng bị từ chối: còn payment PENDING. contributionId={}, userId={}",
                    contributionId, userId);
            throw new BusinessException(
                    BusinessErrorCode.CONTRIBUTION_HAS_PENDING_PAYMENT
            );
        }

        String cancellationReason = request != null
                ? request.cancellationReason()
                : null;

        contribution.setStatus(ContributionStatus.CANCELLED);
        contribution.setCancellationReason(cancellationReason);

        auditRecordService.record(
                contributor,
                AuditAction.CONTRIBUTION_CANCELLED,
                AuditTargetType.CONTRIBUTION,
                contribution.getId(),
                new AuditTargetSnapshot(
                        contribution.getCampaign().getName(),
                        contributor.getEmail(),
                        ContributionStatus.CANCELLED.name()
                ),
                cancellationReason,
                Map.of(
                        "status",
                        Map.of(
                                "before", ContributionStatus.PENDING.name(),
                                "after", ContributionStatus.CANCELLED.name()
                        )
                )
        );
        log.info("[CONTRIBUTION] Hủy khoản đóng. contributionId={}, userId={}, reason={}",
                contribution.getId(), userId, cancellationReason);
    }


    private String normalizeNote(String note) {
        if (note == null || note.isBlank()) {
            return null;
        }

        return note.trim();
    }

    private ContributionResponse toContributionResponse(Contribution contribution) {
        return new ContributionResponse(
                contribution.getId(),
                contribution.getCampaign().getId(),
                contribution.getCampaign().getName(),
                contribution.getContributionType(),
                contribution.getAmount(),
                contribution.getStatus(),
                contribution.getNote(),
                contribution.getCancellationReason(),
                contribution.getCreatedAt(),
                contribution.getConfirmedAt()
        );
    }
}
