package com.thienpm.footballclub.user.service;

import com.thienpm.footballclub.audit.dto.AuditTargetSnapshot;
import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.service.AuditRecordService;
import com.thienpm.footballclub.auth.enums.SessionRevokeReason;
import com.thienpm.footballclub.auth.service.UserSessionService;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.common.util.PaginationHelper;
import com.thienpm.footballclub.membership.entity.Membership;
import com.thienpm.footballclub.membership.enums.MembershipStatus;
import com.thienpm.footballclub.membership.repository.MembershipRepository;
import com.thienpm.footballclub.notification.enums.NotificationResourceType;
import com.thienpm.footballclub.notification.enums.NotificationType;
import com.thienpm.footballclub.notification.service.NotificationService;
import com.thienpm.footballclub.storage.MediaKind;
import com.thienpm.footballclub.storage.StorageService;
import com.thienpm.footballclub.user.dto.*;
import com.thienpm.footballclub.user.entity.Role;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.enums.AccountStatus;
import com.thienpm.footballclub.user.repository.RoleRepository;
import com.thienpm.footballclub.user.repository.UserRepository;
import com.thienpm.footballclub.user.specification.UserSpecification;
import com.thienpm.footballclub.user.support.AvatarUrlResolver;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserService {
    private final UserRepository userRepository;
    private final MembershipRepository membershipRepository;
    private final RoleRepository roleRepository;

    private final UserSessionService userSessionService;
    private final AuditRecordService auditRecordService;
    private final NotificationService notificationService;

    private final StorageService storage;

    private final PasswordEncoder passwordEncoder;
    private final AvatarUrlResolver avatarUrlResolver;

    private static final Set<String> USER_SORT_FIELDS = Set.of(
            "id",
            "email",
            "displayName",
            "createdAt"
    );

    @Transactional(readOnly = true)
    public UserResponse getMe(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.USER_NOT_FOUND
                ));

        return new UserResponse(
                user.getId(),
                user.getEmail(),
                user.getDisplayName(),
                avatarUrlResolver.resolve(user),
                user.getRole().getName(),
                user.getPhone(),
                findLatestMembershipStatus(user.getId())
        );
    }

    @Transactional
    public UserResponse updateProfile(
            Long userId,
            UpdateProfileRequest request
    ) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.USER_NOT_FOUND
                ));

        String newDisplayName = request.newDisplayName();
        String newPhone = request.newPhone();

        // null = không cập nhật trường đó
        if (newDisplayName != null) {
            String normalizedDisplayName = newDisplayName.trim();

            if (!normalizedDisplayName.equals(user.getDisplayName())) {
                user.setDisplayName(normalizedDisplayName);
            }
        }

        if (newPhone != null) {
            // Chuỗi rỗng hoặc chỉ khoảng trắng được hiểu là xóa phone.
            String normalizedPhone = newPhone.isBlank()
                    ? null
                    : newPhone.trim();

            if (!Objects.equals(normalizedPhone, user.getPhone())) {
                user.setPhone(normalizedPhone);
            }
        }

        log.info("User profile updated. userId={}", userId);

        return new UserResponse(
                user.getId(),
                user.getEmail(),
                user.getDisplayName(),
                avatarUrlResolver.resolve(user),
                user.getRole().getName(),
                user.getPhone(),
                findLatestMembershipStatus(user.getId())
        );
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.USER_NOT_FOUND
                ));

        String currentPassword = request.currentPassword();
        String newPassword = request.newPassword();
        String passwordHash = user.getPasswordHash();

        if (!passwordEncoder.matches(currentPassword, passwordHash)) {
            throw new BusinessException(BusinessErrorCode.INVALID_CURRENT_PASSWORD);
        }

        if (passwordEncoder.matches(newPassword, passwordHash)) {
            throw new BusinessException(
                    BusinessErrorCode.PASSWORD_UNCHANGED
            );
        }

        String newPasswordHash = passwordEncoder.encode(newPassword);
        user.setPasswordHash(newPasswordHash);

        // Thu hồi hết session
        userSessionService.revokeAllSessions(
                userId,
                SessionRevokeReason.PASSWORD_CHANGED
        );

        log.info("User password changed. userId={}", userId);
    }

    // ==================== Admin ====================

    @Transactional(readOnly = true)
    public Page<UserSummaryResponse> getUsers(UserFilterRequest request) {

        Pageable pageable = PaginationHelper.toPageable(
                request,
                USER_SORT_FIELDS
        );

        Specification<User> specification =
                UserSpecification.filter(request);

        Page<User> users = userRepository.findAll(
                specification,
                pageable
        );

        return users.map(this::toUserSummaryResponse);
    }

    @Transactional(readOnly = true)
    public UserDetailResponse getDetailsUser(Long userId) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.USER_NOT_FOUND
                ));

        return toUserDetailResponse(user, findLatestMembershipStatus(user.getId()));
    }

    @Transactional
    public UserDetailResponse updateRoleUser(
            Long adminId,
            Long userId,
            UpdateUserRoleRequest request
    ) {
        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.USER_NOT_FOUND
                ));

        if (!"ADMIN".equals(admin.getRole().getName())) {
            log.warn(
                    "Unauthorized admin operation. actorId={}, operation={}",
                    adminId,
                    "UPDATE_USER_ROLE"
            );
            throw new BusinessException(BusinessErrorCode.FORBIDDEN);
        }

        if (Objects.equals(adminId, userId)) {
            throw new BusinessException(BusinessErrorCode.FORBIDDEN);
        }

        Role role = roleRepository.findByName(request.role())
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.ROLE_NOT_FOUND
                ));

        User user = userRepository.findByIdForUpdate(userId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.USER_NOT_FOUND
                ));

        boolean roleChanged = !Objects.equals(
                user.getRole().getId(),
                role.getId()
        );

        if (roleChanged) {
            String oldRole = user.getRole().getName();
            String newRole = role.getName();

            user.setRole(role);

            userSessionService.revokeAllSessions(
                    userId,
                    SessionRevokeReason.SECURITY_EVENT
            );

            String reason = request.reason() == null || request.reason().isBlank()
                    ? null
                    : request.reason().trim();

            auditRecordService.record(
                    admin,
                    AuditAction.USER_ROLE_CHANGED,
                    AuditTargetType.USER,
                    userId,
                    new AuditTargetSnapshot(
                            user.getDisplayName(),
                            user.getEmail(),
                            user.getAccountStatus().name()
                    ),
                    reason,
                    Map.of(
                            "before", oldRole,
                            "after", newRole
                    )
            );

            notificationService.createNotification(
                    user,
                    admin,
                    NotificationType.USER_ROLE_CHANGED,
                    "Vai trò tài khoản đã được thay đổi",
                    "Vai trò tài khoản của bạn đã được thay đổi từ "
                            + oldRole + " thành " + newRole + ".",
                    NotificationResourceType.USER,
                    userId
            );
        }

        return toUserDetailResponse(
                user,
                findLatestMembershipStatus(userId)
        );
    }

    @Transactional
    public UserDetailResponse updateUserStatus(
            Long adminId,
            Long userId,
            UpdateUserStatusRequest request
    ) {
        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.USER_NOT_FOUND
                ));

        if (!"ADMIN".equals(admin.getRole().getName())) {
            log.warn(
                    "Unauthorized admin operation. actorId={}, operation={}",
                    adminId,
                    "UPDATE_USER_STATUS"
            );
            throw new BusinessException(BusinessErrorCode.FORBIDDEN);
        }

        if (Objects.equals(adminId, userId)) {
            throw new BusinessException(BusinessErrorCode.FORBIDDEN);
        }

        AccountStatus target = AccountStatus.fromValue(
                request.accountStatus()
        );

        User user = userRepository.findByIdForUpdate(userId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.USER_NOT_FOUND
                ));

        AccountStatus current = user.getAccountStatus();

        // Không xử lý nếu trạng thái không thay đổi
        if (current == target) {
            return toUserDetailResponse(
                    user,
                    findLatestMembershipStatus(userId)
            );
        }

        // Kiểm tra quy tắc chuyển đổi trạng thái
        if (!current.canTransitionTo(target)) {
            throw new BusinessException(
                    BusinessErrorCode.INVALID_ACCOUNT_STATUS
            );
        }

        String reason = request.reason() == null || request.reason().isBlank()
                ? null
                : request.reason().trim();

        user.setAccountStatus(target);

        switch (target) {
            case LOCKED -> userSessionService.revokeAllSessions(
                    userId,
                    SessionRevokeReason.SECURITY_EVENT
            );

            case DISABLED -> {
                leaveActiveMembership(userId).ifPresent(membership ->
                        auditRecordService.record(
                                admin,
                                AuditAction.MEMBERSHIP_LEFT,
                                AuditTargetType.MEMBERSHIP,
                                membership.getId(),
                                new AuditTargetSnapshot(
                                        membership.getUser().getDisplayName(),
                                        membership.getUser().getEmail(),
                                        membership.getStatus().name()
                                ),
                                reason,
                                Map.of(
                                        "before", MembershipStatus.ACTIVE.name(),
                                        "after", MembershipStatus.LEFT.name()
                                )
                        )
                );

                userSessionService.revokeAllSessions(
                        userId,
                        SessionRevokeReason.ACCOUNT_DISABLED
                );
            }

            case ANONYMIZED -> {
                anonymizeUser(user);
                leaveActiveMembership(userId).ifPresent(membership ->
                        auditRecordService.record(
                                admin,
                                AuditAction.MEMBERSHIP_LEFT,
                                AuditTargetType.MEMBERSHIP,
                                membership.getId(),
                                new AuditTargetSnapshot(
                                        membership.getUser().getDisplayName(),
                                        membership.getUser().getEmail(),
                                        membership.getStatus().name()
                                ),
                                reason,
                                Map.of(
                                        "before", MembershipStatus.ACTIVE.name(),
                                        "after", MembershipStatus.LEFT.name()
                                )
                        )
                );

                userSessionService.revokeAllSessions(
                        userId,
                        SessionRevokeReason.ACCOUNT_DISABLED
                );
            }

            case ACTIVE -> {
                // Không cần xử lý thêm.
                // Membership vẫn giữ nguyên trạng thái.
            }
        }

        auditRecordService.record(
                admin,
                AuditAction.USER_ACCOUNT_STATUS_CHANGED,
                AuditTargetType.USER,
                userId,
                new AuditTargetSnapshot(
                        user.getDisplayName(),
                        user.getEmail(),
                        user.getAccountStatus().name()
                ),
                reason,
                Map.of(
                        "before", current.name(),
                        "after", target.name()
                )
        );

        return toUserDetailResponse(
                user,
                findLatestMembershipStatus(userId)
        );
    }


    private UserSummaryResponse toUserSummaryResponse(User user) {
        return new UserSummaryResponse(
                user.getId(),
                user.getEmail(),
                user.getDisplayName(),
                avatarUrlResolver.resolve(user),
                user.getRole().getName(),
                user.getPhone(),
                user.isEmailVerified(),
                user.getAccountStatus().name(),
                user.getCreatedAt()
        );
    }

    private UserDetailResponse toUserDetailResponse(
            User user,
            String membershipStatus
    ) {
        return new UserDetailResponse(
                user.getId(),
                user.getEmail(),
                user.getDisplayName(),
                avatarUrlResolver.resolve(user),
                user.getRole().getName(),
                user.getPhone(),
                user.isEmailVerified(),
                user.getAccountStatus().name(),
                membershipStatus,
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }

    private void anonymizeUser(User user) {
        String oldAvatarKey = user.getAvatarStorageKey();

        user.setDisplayName("Người dùng đã ẩn danh");
        user.setEmail("anonymized-" + user.getId() + "@anonymized.invalid"); // không trùng, dễ truy vết nội bộ
        user.setPasswordHash(null);
        user.setEmailVerified(false);
        user.setPhone(null);
        user.setAvatarUrl(null);
        user.setAvatarStorageKey(null);
        user.setAnonymizedAt(LocalDateTime.now());

        // Xóa luôn avatar trên kho lưu trữ
        if (oldAvatarKey != null) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    storage.delete(oldAvatarKey, MediaKind.IMAGE);
                }
            });
        }
    }

    private String findLatestMembershipStatus(Long userId) {
        return membershipRepository
                .findFirstByUser_IdOrderByJoinedAtDescIdDesc(userId)
                .map(m -> m.getStatus().name())
                .orElse(null);
    }

    private Optional<Membership> leaveActiveMembership(Long userId) {
        return membershipRepository.findByUser_IdAndStatusForUpdate(
                userId,
                MembershipStatus.ACTIVE
        ).map(membership -> {
            membership.setStatus(MembershipStatus.LEFT);
            membership.setLeftAt(LocalDateTime.now());

            return membership;
        });
    }
}
