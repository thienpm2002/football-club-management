package com.thienpm.footballclub.membership.service;

import com.thienpm.footballclub.audit.dto.AuditTargetSnapshot;
import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.service.AuditRecordService;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.common.request.PaginationRequest;
import com.thienpm.footballclub.common.util.PaginationHelper;
import com.thienpm.footballclub.common.util.UniqueConstraintViolations;
import com.thienpm.footballclub.membership.dto.common.ReviewerResponse;
import com.thienpm.footballclub.membership.dto.membershipRequest.*;
import com.thienpm.footballclub.membership.entity.Membership;
import com.thienpm.footballclub.membership.entity.MembershipRequest;
import com.thienpm.footballclub.membership.enums.MembershipRequestStatus;
import com.thienpm.footballclub.membership.enums.MembershipStatus;
import com.thienpm.footballclub.membership.repository.MembershipRepository;
import com.thienpm.footballclub.membership.repository.MembershipRequestRepository;
import com.thienpm.footballclub.membership.specification.MembershipRequestSpecification;
import com.thienpm.footballclub.notification.enums.NotificationResourceType;
import com.thienpm.footballclub.notification.enums.NotificationType;
import com.thienpm.footballclub.notification.service.NotificationService;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.enums.AccountStatus;
import com.thienpm.footballclub.user.repository.UserRepository;
import com.thienpm.footballclub.user.support.AvatarUrlResolver;
import org.springframework.dao.DataIntegrityViolationException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
public class MembershipRequestService {
    private final AuditRecordService auditRecordService;
    private final NotificationService notificationService;

    private final MembershipRequestRepository membershipRequestRepository;
    private final UserRepository userRepository;
    private final MembershipRepository membershipRepository;

    private final AvatarUrlResolver avatarUrlResolver;

    @PersistenceContext
    private EntityManager entityManager;

    private static final Set<String> MEMBERSHIP_REQUEST_SORT_FIELDS = Set.of(
            "id",
            "createdAt"
    );

    @Transactional
    public MembershipRequestResponse createMembershipRequest(Long userId, CreateMembershipRequest request) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.USER_NOT_FOUND));

        // Người dùng đã là thành viên thì không thể gửi yêu cầu gia nhập lại
        if(membershipRepository.existsByUser_IdAndStatus(userId, MembershipStatus.ACTIVE)) {
            throw new BusinessException(
                    BusinessErrorCode.USER_ALREADY_ACTIVE_MEMBER
            );
        }

        MembershipRequest membershipRequest = new MembershipRequest();

        membershipRequest.setMessage(request.message());
        membershipRequest.setUser(user);
        membershipRequest.setStatus(MembershipRequestStatus.PENDING);

        // Lưu memebership request và xử lý trường hợp user đã có request PENDING
        try {
            membershipRequestRepository.saveAndFlush(membershipRequest);
            entityManager.refresh(membershipRequest);
        } catch (DataIntegrityViolationException ex) {
            if (UniqueConstraintViolations.isViolationOf(
                    ex,
                    "uk_membership_requests_one_pending"
            )) {
                throw new BusinessException(
                        BusinessErrorCode.MEMBERSHIP_REQUEST_ALREADY_PENDING
                );
            }

            throw ex;
        }

        // Gửi thông báo
        List<User> managers = userRepository.findAllByRole_Name("CLUB_MANAGER")
                .stream()
                .filter(manager -> !Objects.equals(manager.getId(), userId))
                .toList();

        notificationService.createNotifications(
                managers,
                user,
                NotificationType.MEMBERSHIP_REQUEST_CREATED,
                "Yêu cầu tham gia CLB mới",
                user.getDisplayName() + " đã gửi yêu cầu tham gia CLB.",
                NotificationResourceType.MEMBERSHIP_REQUEST,
                membershipRequest.getId()
        );

        log.info(
                "Membership request created: requestId={}, userId={}",
                membershipRequest.getId(),
                userId
        );

        return toMembershipRequestResponse(membershipRequest);
    }

    @Transactional
    public void cancelMembershipRequest(Long userId) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.USER_NOT_FOUND));

        // Lock membersip request
        MembershipRequest request = membershipRequestRepository
                .findByUser_IdAndStatusForUpdate(userId, MembershipRequestStatus.PENDING)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.MEMBERSHIP_REQUEST_NOT_FOUND
                ));

        Long requestId = request.getId();

        membershipRequestRepository.delete(request);

        // Gửi thông báo
        List<User> managers = userRepository.findAllByRole_Name("CLUB_MANAGER")
                .stream()
                .filter(manager -> !Objects.equals(manager.getId(), userId))
                .toList();

        notificationService.createNotifications(
                managers,
                user,
                NotificationType.MEMBERSHIP_REQUEST_CANCELLED,
                "Hủy yêu cầu tham gia CLB",
                user.getDisplayName() + " đã hủy yêu cầu tham gia CLB.",
                NotificationResourceType.MEMBERSHIP_REQUEST,
                requestId
        );

        log.info(
                "Membership request cancelled: requestId={}, userId={}",
                requestId,
                userId
        );
    }

    @Transactional(readOnly = true)
    public Page<MembershipRequestResponse> getMyRequestHistory(Long userId, PaginationRequest request) {

        Pageable pageable = PaginationHelper.toPageable(
                request,
                MEMBERSHIP_REQUEST_SORT_FIELDS
        );

        return membershipRequestRepository.findByUser_Id(userId, pageable)
                .map(this::toMembershipRequestResponse);
    }


    // ==================== Club Manager ====================

    @Transactional(readOnly = true)
    public MembershipRequestSummaryResponse getMembershipRequestSummary() {
        return membershipRequestRepository.getMembershipRequestSummary(
                MembershipRequestStatus.PENDING,
                List.of(
                        MembershipRequestStatus.APPROVED,
                        MembershipRequestStatus.REJECTED
                )
        );
    }

    @Transactional(readOnly = true)
    public Page<ManagerMembershipRequestResponse> getMembershipRequests(MembershipRequestFilter request) {
        Pageable pageable = PaginationHelper.toPageable(
                request,
                MEMBERSHIP_REQUEST_SORT_FIELDS
        );

        Specification<MembershipRequest> specification =
                MembershipRequestSpecification.filter(request);

        Page<MembershipRequest> membershipRequests = membershipRequestRepository.findAll(
                specification,
                pageable
        );

        return membershipRequests.map(this::toManagerMembershipRequestResponse);
    }

    @Transactional(readOnly = true)
    public ManagerMembershipRequestDetailResponse getMembershipRequestDetail(Long membershipRequestId) {
        MembershipRequest membershipRequest = membershipRequestRepository
                .findWithDetailsById(membershipRequestId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.MEMBERSHIP_REQUEST_NOT_FOUND
                ));

        return toManagerMembershipRequestDetailResponse(membershipRequest);
    }

    @Transactional
    public void approveMembershipRequest(Long userId, Long membershipRequestId) {

        User reviewer = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.USER_NOT_FOUND
                ));

        if (!"CLUB_MANAGER".equals(reviewer.getRole().getName())) {
            throw new BusinessException(BusinessErrorCode.FORBIDDEN);
        }

        // Find and lock membership request
        MembershipRequest membershipRequest = membershipRequestRepository
                .findByIdForUpdate(membershipRequestId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.MEMBERSHIP_REQUEST_NOT_FOUND
                ));

        if (Objects.equals(userId, membershipRequest.getUser().getId())) {
            throw new BusinessException(BusinessErrorCode.FORBIDDEN);
        }

        if (membershipRequest.getStatus() != MembershipRequestStatus.PENDING) {
            throw new BusinessException(
                    BusinessErrorCode.MEMBERSHIP_REQUEST_ALREADY_PROCESSED
            );
        }

        User applicant = membershipRequest.getUser();

        if (applicant.getAccountStatus() != AccountStatus.ACTIVE) {
            throw new BusinessException(BusinessErrorCode.ACCOUNT_DISABLED);
        }

        if (membershipRepository.existsByUser_IdAndStatus(
                applicant.getId(),
                MembershipStatus.ACTIVE
        )) {
            throw new BusinessException(
                    BusinessErrorCode.USER_ALREADY_ACTIVE_MEMBER
            );
        }

        LocalDateTime now = LocalDateTime.now();

        membershipRequest.setStatus(MembershipRequestStatus.APPROVED);
        membershipRequest.setReviewedBy(reviewer);
        membershipRequest.setReviewedAt(now);

        Membership membership = new Membership();
        membership.setUser(applicant);
        membership.setStatus(MembershipStatus.ACTIVE);
        membership.setJoinedAt(now);
        membership.setApprovedBy(reviewer);

        membershipRepository.save(membership);

        // Gửi thông báo
        notificationService.createNotification(
                applicant,
                reviewer,
                NotificationType.MEMBERSHIP_REQUEST_APPROVED,
                "Duyệt yêu cầu tham gia CLB",
                reviewer.getDisplayName() + " đã duyệt yêu cầu tham gia CLB của bạn. Bạn chính thức trở thành thành viên của CLB.",
                NotificationResourceType.MEMBERSHIP_REQUEST,
                membershipRequestId
        );

        // Ghi nhật ký
        auditRecordService.record(
                reviewer,
                AuditAction.MEMBERSHIP_REQUEST_APPROVED,
                AuditTargetType.MEMBERSHIP_REQUEST,
                membershipRequest.getId(),
                new AuditTargetSnapshot(
                        membershipRequest.getUser().getDisplayName(),
                        membershipRequest.getUser().getEmail(),
                        membershipRequest.getStatus().name()
                ),
                null,
                Map.of(
                        "before", MembershipRequestStatus.PENDING.name(),
                        "after", MembershipRequestStatus.APPROVED.name()
                )
        );
    }

    @Transactional
    public void rejectMembershipRequest(
            Long userId,
            Long membershipRequestId,
            RejectMembershipRequest request
    ) {

        User reviewer = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.USER_NOT_FOUND
                ));

        if(!"CLUB_MANAGER".equals(reviewer.getRole().getName())) {
            throw new BusinessException(BusinessErrorCode.FORBIDDEN);
        }

        // Find and lock membership request
        MembershipRequest membershipRequest = membershipRequestRepository
                .findByIdForUpdate(membershipRequestId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.MEMBERSHIP_REQUEST_NOT_FOUND
                ));

        User applicant = membershipRequest.getUser();

        if (Objects.equals(userId, applicant.getId())) {
            throw new BusinessException(BusinessErrorCode.FORBIDDEN);
        }

        if (membershipRequest.getStatus() != MembershipRequestStatus.PENDING) {
            throw new BusinessException(
                    BusinessErrorCode.MEMBERSHIP_REQUEST_ALREADY_PROCESSED
            );
        }

        LocalDateTime now = LocalDateTime.now();

        String rejectionReason = request.reason() == null
                || request.reason().isBlank()
                ? null
                : request.reason().trim();

        membershipRequest.setStatus(MembershipRequestStatus.REJECTED);
        membershipRequest.setReviewedBy(reviewer);
        membershipRequest.setReviewedAt(now);
        membershipRequest.setRejectionReason(rejectionReason);


        // Gửi thông báo
        String content = reviewer.getDisplayName()
                + " đã từ chối yêu cầu tham gia CLB của bạn."
                + (rejectionReason != null
                ? " Lý do: " + rejectionReason
                : "");

        notificationService.createNotification(
                applicant,
                reviewer,
                NotificationType.MEMBERSHIP_REQUEST_REJECTED,
                "Từ chối yêu cầu tham gia CLB",
                content,
                NotificationResourceType.MEMBERSHIP_REQUEST,
                membershipRequestId
        );

        // Ghi nhật ký
        auditRecordService.record(
                reviewer,
                AuditAction.MEMBERSHIP_REQUEST_REJECTED,
                AuditTargetType.MEMBERSHIP_REQUEST,
                membershipRequest.getId(),
                new AuditTargetSnapshot(
                        membershipRequest.getUser().getDisplayName(),
                        membershipRequest.getUser().getEmail(),
                        membershipRequest.getStatus().name()
                ),
                rejectionReason,
                Map.of(
                        "before", MembershipRequestStatus.PENDING.name(),
                        "after", MembershipRequestStatus.REJECTED.name()
                )
        );
    }

    private MembershipRequestResponse toMembershipRequestResponse(
            MembershipRequest membershipRequest
    ) {
        return new MembershipRequestResponse(
                membershipRequest.getId(),
                membershipRequest.getStatus(),
                membershipRequest.getMessage(),
                toReviewerResponse(membershipRequest.getReviewedBy()),
                membershipRequest.getRejectionReason(),
                membershipRequest.getCreatedAt(),
                membershipRequest.getReviewedAt()
        );
    }

    private ManagerMembershipRequestResponse toManagerMembershipRequestResponse(
            MembershipRequest membershipRequest
    ) {
        return new ManagerMembershipRequestResponse(
                membershipRequest.getId(),
                toSenderResponse(membershipRequest.getUser()),
                membershipRequest.getStatus(),
                membershipRequest.getMessage(),
                membershipRequest.getCreatedAt()
        );
    }

    private ManagerMembershipRequestDetailResponse toManagerMembershipRequestDetailResponse(
            MembershipRequest membershipRequest
    ) {
        return new ManagerMembershipRequestDetailResponse(
                membershipRequest.getId(),
                toSenderResponse(membershipRequest.getUser()),
                membershipRequest.getStatus(),
                membershipRequest.getMessage(),
                toReviewerResponse(membershipRequest.getReviewedBy()),
                membershipRequest.getRejectionReason(),
                membershipRequest.getCreatedAt(),
                membershipRequest.getReviewedAt()
        );
    }

    private SenderResponse toSenderResponse(User user) {
        return new SenderResponse(
                user.getId(),
                user.getDisplayName(),
                user.getEmail(),
                avatarUrlResolver.resolve(user)
        );
    }

    private ReviewerResponse toReviewerResponse(User user) {
        if (user == null) {
            return null;
        }

        return new ReviewerResponse(
                user.getId(),
                user.getDisplayName(),
                user.getEmail(),
                avatarUrlResolver.resolve(user)
        );
    }
}
