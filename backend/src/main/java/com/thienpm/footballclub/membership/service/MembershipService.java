package com.thienpm.footballclub.membership.service;

import com.thienpm.footballclub.audit.dto.AuditTargetSnapshot;
import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.service.AuditRecordService;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.common.util.PaginationHelper;
import com.thienpm.footballclub.membership.dto.common.ReviewerResponse;
import com.thienpm.footballclub.membership.dto.member.*;
import com.thienpm.footballclub.membership.entity.Membership;
import com.thienpm.footballclub.membership.enums.MembershipStatus;
import com.thienpm.footballclub.membership.repository.MembershipRepository;
import com.thienpm.footballclub.notification.enums.NotificationResourceType;
import com.thienpm.footballclub.notification.enums.NotificationType;
import com.thienpm.footballclub.notification.service.NotificationService;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.repository.UserRepository;
import com.thienpm.footballclub.user.support.AvatarUrlResolver;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class MembershipService {
    private final MembershipRepository membershipRepository;
    private final UserRepository userRepository;

    private final AuditRecordService auditRecordService;
    private final NotificationService notificationService;

    private final AvatarUrlResolver avatarUrlResolver;

    private static final Set<String> MEMBERS_SORT_FIELDS = Set.of(
            "id",
            "createdAt"
    );

    private static final Set<String> MEMBER_HISTORY_SORT_FIELDS = Set.of(
            "id",
            "createdAt"
    );

    @Transactional
    public void leaveClub(Long userId) {
        Membership membership = membershipRepository
                .findByUser_IdAndStatusForUpdate(
                        userId,
                        MembershipStatus.ACTIVE
                )
                .orElse(null);

        if(membership == null) {
            return;
        }

        // Update membership
        membership.setStatus(MembershipStatus.LEFT);
        membership.setLeftAt(LocalDateTime.now());

        User user = membership.getUser();

        // Gửi thông báo
        List<User> managers = userRepository.findAllByRole_Name("CLUB_MANAGER")
                .stream()
                .filter(manager -> !Objects.equals(manager.getId(), user.getId()))
                .toList();

        notificationService.createNotifications(
                managers,
                user,
                NotificationType.MEMBERSHIP_LEFT,
                "Thành viên rời CLB",
                user.getDisplayName() + " đã tự rời khỏi CLB.",
                NotificationResourceType.MEMBERSHIP,
                membership.getId()
        );

        // Ghi nhật ký
        auditRecordService.record(
                user,
                AuditAction.MEMBERSHIP_LEFT,
                AuditTargetType.MEMBERSHIP,
                membership.getId(),
                new AuditTargetSnapshot(
                        membership.getUser().getDisplayName(),
                        membership.getUser().getEmail(),
                        membership.getStatus().name()
                ),
                null,
                Map.of(
                        "before", MembershipStatus.ACTIVE.name(),
                        "after", MembershipStatus.LEFT.name()
                )
        );
    }

    @Transactional(readOnly = true)
    public Page<MemberResponse> getMembers(
            Long userId,
            MemberPageRequest request
    ) {
        if (!membershipRepository.existsByUser_IdAndStatus(
                userId, MembershipStatus.ACTIVE
        )) {
            throw new BusinessException(BusinessErrorCode.FORBIDDEN);
        }

        Pageable pageable = PaginationHelper.toPageable(
                request,
                MEMBERS_SORT_FIELDS
        );

        String keyword = request.getKeyword();

        if (keyword != null) {
            keyword = keyword.trim();
            if (keyword.isEmpty()) {
                keyword = null;
            }
        }

        return membershipRepository.findMembers(
                MembershipStatus.ACTIVE,
                keyword,
                pageable
        );
    }

    // ==================== Manager Club ====================


    @Transactional(readOnly = true)
    public ManagerMemberSummaryResponse getManagerMemberSummary() {
        ZoneId zoneId = ZoneId.of("Asia/Ho_Chi_Minh");

        LocalDateTime now = LocalDateTime.now(zoneId);
        LocalDateTime last30DaysStart = now.minusDays(30);
        LocalDateTime last7DaysStart = now.minusDays(7);

        return membershipRepository.getManagerMemberSummary(
                MembershipStatus.ACTIVE,
                last30DaysStart,
                last7DaysStart,
                now
        );
    }

    @Transactional
    public void removeMember(Long userId, Long membershipId) {
        User manager = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.USER_NOT_FOUND
                ));

        if (!"CLUB_MANAGER".equals(manager.getRole().getName())) {
            throw new BusinessException(BusinessErrorCode.FORBIDDEN);
        }

        Membership membership = membershipRepository
                .findByIdAndStatusForUpdate(
                        membershipId,
                        MembershipStatus.ACTIVE
                )
                .orElse(null);

        if (membership == null) {
            return;
        }

        User user = membership.getUser();

        if(Objects.equals(userId, user.getId())) {
            throw new BusinessException(BusinessErrorCode.FORBIDDEN);
        }

        membership.setStatus(MembershipStatus.LEFT);
        membership.setLeftAt(LocalDateTime.now());

        // Gửi thông báo
        notificationService.createNotification(
                user,
                manager,
                NotificationType.MEMBERSHIP_REMOVED,
                "Xóa thành viên khỏi CLB",
                manager.getDisplayName() + " đã xóa bạn khỏi CLB.",
                NotificationResourceType.MEMBERSHIP,
                membershipId
        );

        // Ghi nhật ký
        auditRecordService.record(
                manager,
                AuditAction.MEMBERSHIP_REMOVED,
                AuditTargetType.MEMBERSHIP,
                membership.getId(),
                new AuditTargetSnapshot(
                        membership.getUser().getDisplayName(),
                        membership.getUser().getEmail(),
                        membership.getStatus().name()
                ),
                null,
                Map.of(
                        "before", MembershipStatus.ACTIVE.name(),
                        "after", MembershipStatus.LEFT.name()
                )
        );
    }

    @Transactional(readOnly = true)
    public Page<ManagerMemberResponse> getManagerMembers(
            MemberPageRequest request
    ) {

        Pageable pageable = PaginationHelper.toPageable(
                request,
                MEMBERS_SORT_FIELDS
        );

        String keyword = request.getKeyword();

        if (keyword != null) {
            keyword = keyword.trim();
            if (keyword.isEmpty()) {
                keyword = null;
            }
        }

        return membershipRepository.findManagerMembers(
                MembershipStatus.ACTIVE,
                keyword,
                pageable
        );
    }

    @Transactional(readOnly = true)
    public ManagerMemberDetailResponse getMemberDetails(Long membershipId) {
        Membership membership = membershipRepository
                .findWithDetailsById(membershipId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.MEMBERSHIP_NOT_FOUND
                ));

        User member = membership.getUser();

        return new ManagerMemberDetailResponse(
                membership.getId(),
                member.getId(),
                member.getDisplayName(),
                avatarUrlResolver.resolve(member),
                member.getEmail(),
                member.getPhone(),
                membership.getStatus(),
                membership.getJoinedAt(),
                membership.getLeftAt(),
                toReviewerResponse(membership.getApprovedBy())
        );
    }

    @Transactional(readOnly = true)
    public ManagerMemberHistorySummaryResponse getManagerMemberHistorySummary() {
        ZoneId zoneId = ZoneId.of("Asia/Ho_Chi_Minh");

        LocalDateTime now = LocalDateTime.now(zoneId);
        LocalDateTime last30DaysStart = now.minusDays(30);
        LocalDateTime last7DaysStart = now.minusDays(7);

        return membershipRepository.getManagerMemberHistorySummary(
                MembershipStatus.LEFT,
                last30DaysStart,
                last7DaysStart,
                now
        );
    }

    @Transactional(readOnly = true)
    public Page<ManagerMemberHistoryResponse> getMemberHistory(
            MemberPageRequest request
    ) {
        Pageable pageable = PaginationHelper.toPageable(
                request,
                MEMBER_HISTORY_SORT_FIELDS
        );

        String keyword = request.getKeyword();

        if (keyword != null) {
            keyword = keyword.trim();

            if (keyword.isEmpty()) {
                keyword = null;
            }
        }

        return membershipRepository.findManagerMemberHistory(
                MembershipStatus.LEFT,
                keyword,
                pageable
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
