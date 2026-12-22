package com.thienpm.footballclub.user.service;

import com.thienpm.footballclub.audit.dto.AuditTargetSnapshot;
import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.service.AuditRecordService;
import com.thienpm.footballclub.auth.enums.SessionRevokeReason;
import com.thienpm.footballclub.auth.service.UserSessionService;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.membership.entity.Membership;
import com.thienpm.footballclub.membership.enums.MembershipStatus;
import com.thienpm.footballclub.membership.repository.MembershipRepository;
import com.thienpm.footballclub.storage.StorageService;
import com.thienpm.footballclub.user.dto.*;
import com.thienpm.footballclub.user.entity.Role;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.enums.AccountStatus;
import com.thienpm.footballclub.user.repository.RoleRepository;
import com.thienpm.footballclub.user.repository.UserRepository;
import com.thienpm.footballclub.user.support.AvatarUrlResolver;
import com.thienpm.footballclub.notification.enums.NotificationResourceType;
import com.thienpm.footballclub.notification.enums.NotificationType;
import com.thienpm.footballclub.notification.service.NotificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private MembershipRepository membershipRepository;

    @Mock
    private RoleRepository roleRepository;

    @Mock
    private UserSessionService userSessionService;

    @Mock
    private AuditRecordService auditRecordService;

    @Mock
    private NotificationService notificationService;

    @Mock
    private StorageService storage;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private AvatarUrlResolver avatarUrlResolver;

    @InjectMocks
    private UserService userService;

    private User admin;
    private User targetUser;

    private Role adminRole;
    private Role memberRole;

    @BeforeEach
    void setUp() {
        adminRole = createRole(1L, "ADMIN");
        memberRole = createRole(2L, "MEMBER");

        admin = createUser(
                1L,
                adminRole,
                AccountStatus.ACTIVE
        );

        targetUser = createUser(
                2L,
                memberRole,
                AccountStatus.ACTIVE
        );
    }

    // =========================================================
    // changePassword()
    // =========================================================

    // Trường hợp: Không tìm thấy tài khoản cần đổi mật khẩu.
    @Test
    void changePassword_shouldThrowException_whenUserNotFound() {
        when(userRepository.findById(2L))
                .thenReturn(Optional.empty());

        assertThrows(
                BusinessException.class,
                () -> userService.changePassword(
                        2L,
                        createPasswordRequest(
                                "oldPassword",
                                "newPassword"
                        )
                )
        );

        verifyNoInteractions(passwordEncoder);
        verifyNoInteractions(userSessionService);
    }

    // Trường hợp: Mật khẩu hiện tại người dùng nhập không chính xác.
    @Test
    void changePassword_shouldThrowException_whenCurrentPasswordIncorrect() {
        targetUser.setPasswordHash("encodedOldPassword");

        when(userRepository.findById(2L))
                .thenReturn(Optional.of(targetUser));

        when(passwordEncoder.matches(
                "wrongPassword",
                "encodedOldPassword"
        )).thenReturn(false);

        assertThrows(
                BusinessException.class,
                () -> userService.changePassword(
                        2L,
                        createPasswordRequest(
                                "wrongPassword",
                                "newPassword"
                        )
                )
        );

        verify(passwordEncoder, never()).encode(anyString());
        verifyNoInteractions(userSessionService);
    }

    // Trường hợp: Mật khẩu mới giống mật khẩu hiện tại.
    @Test
    void changePassword_shouldThrowException_whenNewPasswordUnchanged() {
        targetUser.setPasswordHash("encodedOldPassword");

        when(userRepository.findById(2L))
                .thenReturn(Optional.of(targetUser));

        when(passwordEncoder.matches(
                "oldPassword",
                "encodedOldPassword"
        )).thenReturn(true);

        when(passwordEncoder.matches(
                "newPassword",
                "encodedOldPassword"
        )).thenReturn(true);

        assertThrows(
                BusinessException.class,
                () -> userService.changePassword(
                        2L,
                        createPasswordRequest(
                                "oldPassword",
                                "newPassword"
                        )
                )
        );

        verify(passwordEncoder, never()).encode(anyString());
        verifyNoInteractions(userSessionService);
    }

    // Trường hợp: Đổi mật khẩu thành công và thu hồi toàn bộ session.
    @Test
    void changePassword_shouldUpdatePasswordAndRevokeSessions_whenSuccessful() {
        targetUser.setPasswordHash("encodedOldPassword");

        when(userRepository.findById(2L))
                .thenReturn(Optional.of(targetUser));

        when(passwordEncoder.matches(
                "oldPassword",
                "encodedOldPassword"
        )).thenReturn(true);

        when(passwordEncoder.matches(
                "newPassword",
                "encodedOldPassword"
        )).thenReturn(false);

        when(passwordEncoder.encode("newPassword"))
                .thenReturn("encodedNewPassword");

        userService.changePassword(
                2L,
                createPasswordRequest(
                        "oldPassword",
                        "newPassword"
                )
        );

        assertEquals(
                "encodedNewPassword",
                targetUser.getPasswordHash()
        );

        verify(userSessionService).revokeAllSessions(
                2L,
                SessionRevokeReason.PASSWORD_CHANGED
        );
    }

    // =========================================================
    // getUsers()
    // =========================================================

    // Trường hợp: Lấy danh sách người dùng thành công.
    @Test
    void getUsers_shouldReturnUserSummaryPage() {
        UserFilterRequest request = new UserFilterRequest();

        Page<User> userPage = new PageImpl<>(
                List.of(targetUser),
                PageRequest.of(0, 10),
                1
        );

        when(userRepository.findAll(
                org.mockito.ArgumentMatchers.<Specification<User>>any(),
                any(Pageable.class)
        )).thenReturn(userPage);

        Page<UserSummaryResponse> result = userService.getUsers(request);

        assertNotNull(result);
        assertEquals(1, result.getTotalElements());
        assertEquals(1, result.getContent().size());

        verify(userRepository).findAll(
                org.mockito.ArgumentMatchers.<Specification<User>>any(),
                any(Pageable.class)
        );

        verify(avatarUrlResolver).resolve(targetUser);
    }

    // =========================================================
    // updateRoleUser()
    // =========================================================

    // Trường hợp: Không tìm thấy tài khoản admin thực hiện thao tác.
    @Test
    void updateRoleUser_shouldThrowException_whenAdminNotFound() {
        when(userRepository.findById(1L))
                .thenReturn(Optional.empty());

        assertThrows(
                BusinessException.class,
                () -> userService.updateRoleUser(
                        1L,
                        2L,
                        createRoleRequest("ADMIN")
                )
        );

        verifyNoInteractions(roleRepository);
        verifyNoInteractions(auditRecordService);
        verifyNoInteractions(notificationService);
    }

    // Trường hợp: Người thực hiện không có quyền ADMIN.
    @Test
    void updateRoleUser_shouldThrowException_whenActorIsNotAdmin() {
        User normalUser = createUser(
                1L,
                memberRole,
                AccountStatus.ACTIVE
        );

        when(userRepository.findById(1L))
                .thenReturn(Optional.of(normalUser));

        assertThrows(
                BusinessException.class,
                () -> userService.updateRoleUser(
                        1L,
                        2L,
                        createRoleRequest("ADMIN")
                )
        );

        verifyNoInteractions(roleRepository);
        verifyNoInteractions(auditRecordService);
        verifyNoInteractions(notificationService);
    }

    // Trường hợp: Admin không được tự thay đổi role của chính mình.
    @Test
    void updateRoleUser_shouldThrowException_whenAdminChangesOwnRole() {
        when(userRepository.findById(1L))
                .thenReturn(Optional.of(admin));

        assertThrows(
                BusinessException.class,
                () -> userService.updateRoleUser(
                        1L,
                        1L,
                        createRoleRequest("MEMBER")
                )
        );

        verifyNoInteractions(roleRepository);
        verifyNoInteractions(auditRecordService);
        verifyNoInteractions(notificationService);
    }

    // Trường hợp: Role yêu cầu không tồn tại trong hệ thống.
    @Test
    void updateRoleUser_shouldThrowException_whenRoleNotFound() {
        when(userRepository.findById(1L))
                .thenReturn(Optional.of(admin));

        when(roleRepository.findByName("UNKNOWN"))
                .thenReturn(Optional.empty());

        assertThrows(
                BusinessException.class,
                () -> userService.updateRoleUser(
                        1L,
                        2L,
                        createRoleRequest("UNKNOWN")
                )
        );

        verify(auditRecordService, never()).record(
                any(),
                any(),
                any(),
                any(),
                any(),
                any(),
                any()
        );
        verifyNoInteractions(notificationService);
    }

    // Trường hợp: Đổi role thành công, thu hồi session và ghi audit.
    @Test
    void updateRoleUser_shouldUpdateRoleRevokeSessionsAndRecordAudit_whenSuccessful() {
        when(userRepository.findById(1L))
                .thenReturn(Optional.of(admin));

        when(roleRepository.findByName("ADMIN"))
                .thenReturn(Optional.of(adminRole));

        when(userRepository.findByIdForUpdate(2L))
                .thenReturn(Optional.of(targetUser));

        Membership membership = createActiveMembership(targetUser);
        when(membershipRepository.findFirstByUser_IdOrderByJoinedAtDescIdDesc(2L))
                .thenReturn(Optional.of(membership));

        userService.updateRoleUser(
                1L,
                2L,
                createRoleRequest("ADMIN")
        );

        assertEquals(
                adminRole.getId(),
                targetUser.getRole().getId()
        );
        assertEquals(MembershipStatus.ACTIVE, membership.getStatus());
        verify(membershipRepository, never()).findByIdAndStatusForUpdate(
                2L,
                MembershipStatus.ACTIVE
        );

        verify(userSessionService).revokeAllSessions(
                2L,
                SessionRevokeReason.SECURITY_EVENT
        );

        verify(auditRecordService).record(
                eq(admin),
                eq(AuditAction.USER_ROLE_CHANGED),
                eq(AuditTargetType.USER),
                eq(2L),
                eq(new AuditTargetSnapshot(
                        targetUser.getDisplayName(),
                        targetUser.getEmail(),
                        targetUser.getAccountStatus().name()
                )),
                isNull(),
                anyMap()
        );

        verify(notificationService).createNotification(
                eq(targetUser),
                eq(admin),
                eq(NotificationType.USER_ROLE_CHANGED),
                anyString(),
                anyString(),
                eq(NotificationResourceType.USER),
                eq(2L)
        );
    }

    // Trường hợp: Role yêu cầu giống role hiện tại, không tạo thay đổi.
    @Test
    void updateRoleUser_shouldNotRevokeSessionsOrRecordAudit_whenRoleUnchanged() {
        when(userRepository.findById(1L))
                .thenReturn(Optional.of(admin));

        when(roleRepository.findByName("MEMBER"))
                .thenReturn(Optional.of(memberRole));

        when(userRepository.findByIdForUpdate(2L))
                .thenReturn(Optional.of(targetUser));

        userService.updateRoleUser(
                1L,
                2L,
                createRoleRequest("MEMBER")
        );

        verifyNoInteractions(userSessionService);
        verifyNoInteractions(auditRecordService);
        verifyNoInteractions(notificationService);

        assertEquals(
                memberRole.getId(),
                targetUser.getRole().getId()
        );
    }

    // =========================================================
    // updateUserStatus()
    // =========================================================

    // Trường hợp: Người thực hiện không tồn tại.
    @Test
    void updateUserStatus_shouldThrowException_whenAdminNotFound() {
        when(userRepository.findById(1L))
                .thenReturn(Optional.empty());

        assertThrows(
                BusinessException.class,
                () -> userService.updateUserStatus(
                        1L,
                        2L,
                        createStatusRequest("LOCKED")
                )
        );
    }

    // Trường hợp: Admin không được tự thay đổi trạng thái tài khoản.
    @Test
    void updateUserStatus_shouldThrowException_whenAdminChangesOwnStatus() {
        when(userRepository.findById(1L))
                .thenReturn(Optional.of(admin));

        assertThrows(
                BusinessException.class,
                () -> userService.updateUserStatus(
                        1L,
                        1L,
                        createStatusRequest("LOCKED")
                )
        );
    }

    // Trường hợp: Giá trị trạng thái không hợp lệ.
    @Test
    void updateUserStatus_shouldThrowException_whenStatusInvalid() {
        when(userRepository.findById(1L))
                .thenReturn(Optional.of(admin));

        assertThrows(
                BusinessException.class,
                () -> userService.updateUserStatus(
                        1L,
                        2L,
                        createStatusRequest("UNKNOWN")
                )
        );

        verify(userRepository, never()).findByIdForUpdate(2L);
    }

    // Trường hợp: Không tìm thấy tài khoản cần thay đổi trạng thái.
    @Test
    void updateUserStatus_shouldThrowException_whenTargetUserNotFound() {
        when(userRepository.findById(1L))
                .thenReturn(Optional.of(admin));

        when(userRepository.findByIdForUpdate(2L))
                .thenReturn(Optional.empty());

        assertThrows(
                BusinessException.class,
                () -> userService.updateUserStatus(
                        1L,
                        2L,
                        createStatusRequest("LOCKED")
                )
        );
    }

    // Trường hợp: Không cho phép chuyển từ ANONYMIZED về ACTIVE.
    @Test
    void updateUserStatus_shouldThrowException_whenTransitionInvalid() {
        targetUser.setAccountStatus(AccountStatus.ANONYMIZED);

        when(userRepository.findById(1L))
                .thenReturn(Optional.of(admin));

        when(userRepository.findByIdForUpdate(2L))
                .thenReturn(Optional.of(targetUser));

        assertThrows(
                BusinessException.class,
                () -> userService.updateUserStatus(
                        1L,
                        2L,
                        createStatusRequest("ACTIVE")
                )
        );

        verifyNoInteractions(userSessionService);
        verifyNoInteractions(auditRecordService);
    }

    // Trường hợp: Trạng thái yêu cầu giống trạng thái hiện tại.
    // Không thu hồi session và không tạo audit mới.
    @Test
    void updateUserStatus_shouldNotRevokeSessionsOrRecordAudit_whenStatusUnchanged() {
        when(userRepository.findById(1L))
                .thenReturn(Optional.of(admin));

        when(userRepository.findByIdForUpdate(2L))
                .thenReturn(Optional.of(targetUser));

        userService.updateUserStatus(
                1L,
                2L,
                createStatusRequest("ACTIVE")
        );

        verifyNoInteractions(userSessionService);
        verifyNoInteractions(auditRecordService);
    }

    // Trường hợp: Khóa tài khoản thành công.
    // Các session cũ phải bị thu hồi.

    @Test
    void updateUserStatus_shouldLockAccountAndRevokeSessions_whenLocked() {
        when(userRepository.findById(1L))
                .thenReturn(Optional.of(admin));

        when(userRepository.findByIdForUpdate(2L))
                .thenReturn(Optional.of(targetUser));

        userService.updateUserStatus(
                1L,
                2L,
                createStatusRequest("LOCKED")
        );

        assertEquals(
                AccountStatus.LOCKED,
                targetUser.getAccountStatus()
        );

        verify(userSessionService).revokeAllSessions(
                2L,
                SessionRevokeReason.SECURITY_EVENT
        );

        verify(auditRecordService).record(
                eq(admin),
                eq(AuditAction.USER_ACCOUNT_STATUS_CHANGED),
                eq(AuditTargetType.USER),
                eq(2L),
                eq(new AuditTargetSnapshot(
                        targetUser.getDisplayName(),
                        targetUser.getEmail(),
                        AccountStatus.LOCKED.name()
                )),
                isNull(),
                eq(Map.of(
                        "before", AccountStatus.ACTIVE.name(),
                        "after", AccountStatus.LOCKED.name()
                ))
        );

        verify(auditRecordService, never()).record(
                eq(admin),
                eq(AuditAction.MEMBERSHIP_LEFT),
                eq(AuditTargetType.MEMBERSHIP),
                anyLong(),
                any(AuditTargetSnapshot.class),
                any(),
                anyMap()
        );

        verify(membershipRepository, never())
                .findByUser_IdAndStatusForUpdate(
                        2L,
                        MembershipStatus.ACTIVE
                );
    }


    // Trường hợp: Vô hiệu hóa tài khoản.
    // Membership ACTIVE chuyển thành LEFT và session bị thu hồi.

    @Test
    void updateUserStatus_shouldDisableAccountAndLeaveMembership_whenDisabled() {
        Membership membership = createActiveMembership(targetUser);

        when(userRepository.findById(1L))
                .thenReturn(Optional.of(admin));

        when(userRepository.findByIdForUpdate(2L))
                .thenReturn(Optional.of(targetUser));

        membership.setId(30L);

        when(membershipRepository.findByUser_IdAndStatusForUpdate(
                2L,
                MembershipStatus.ACTIVE
        )).thenReturn(Optional.of(membership));

        userService.updateUserStatus(
                1L,
                2L,
                createStatusRequest("DISABLED")
        );

        assertEquals(
                AccountStatus.DISABLED,
                targetUser.getAccountStatus()
        );

        assertEquals(
                MembershipStatus.LEFT,
                membership.getStatus()
        );

        assertNotNull(membership.getLeftAt());

        verify(userSessionService).revokeAllSessions(
                2L,
                SessionRevokeReason.ACCOUNT_DISABLED
        );

        verify(membershipRepository).findByUser_IdAndStatusForUpdate(
                2L,
                MembershipStatus.ACTIVE
        );

        verify(auditRecordService).record(
                eq(admin),
                eq(AuditAction.USER_ACCOUNT_STATUS_CHANGED),
                eq(AuditTargetType.USER),
                eq(2L),
                eq(new AuditTargetSnapshot(
                        targetUser.getDisplayName(),
                        targetUser.getEmail(),
                        AccountStatus.DISABLED.name()
                )),
                isNull(),
                eq(Map.of(
                        "before", AccountStatus.ACTIVE.name(),
                        "after", AccountStatus.DISABLED.name()
                ))
        );

        verify(auditRecordService).record(
                eq(admin),
                eq(AuditAction.MEMBERSHIP_LEFT),
                eq(AuditTargetType.MEMBERSHIP),
                eq(30L),
                eq(new AuditTargetSnapshot(
                        "Test User 2",
                        "user2@example.com",
                        "LEFT"
                )),
                isNull(),
                eq(Map.of(
                        "before", MembershipStatus.ACTIVE.name(),
                        "after", MembershipStatus.LEFT.name()
                ))
        );
    }


    // Trường hợp: Ẩn danh tài khoản đã bị vô hiệu hóa.
    // Thông tin nhận diện được thay thế và membership chuyển thành LEFT.

    @Test
    void updateUserStatus_shouldAnonymizeAccount_whenAnonymized() {
        targetUser.setAccountStatus(AccountStatus.DISABLED);
        targetUser.setEmail("user@example.com");
        targetUser.setDisplayName("Test User");
        targetUser.setPasswordHash("passwordHash");
        targetUser.setEmailVerified(true);
        targetUser.setPhone("0123456789");

        Membership membership = createActiveMembership(targetUser);

        when(userRepository.findById(1L))
                .thenReturn(Optional.of(admin));

        when(userRepository.findByIdForUpdate(2L))
                .thenReturn(Optional.of(targetUser));

        membership.setId(31L);

        when(membershipRepository.findByUser_IdAndStatusForUpdate(
                2L,
                MembershipStatus.ACTIVE
        )).thenReturn(Optional.of(membership));

        userService.updateUserStatus(
                1L,
                2L,
                createStatusRequest("ANONYMIZED")
        );

        assertEquals(
                AccountStatus.ANONYMIZED,
                targetUser.getAccountStatus()
        );

        assertEquals(
                "Người dùng đã ẩn danh",
                targetUser.getDisplayName()
        );

        assertEquals(
                "anonymized-2@anonymized.invalid",
                targetUser.getEmail()
        );

        assertNull(targetUser.getPasswordHash());
        assertNull(targetUser.getPhone());
        assertFalse(targetUser.isEmailVerified());
        assertNotNull(targetUser.getAnonymizedAt());

        assertEquals(
                MembershipStatus.LEFT,
                membership.getStatus()
        );

        verify(userSessionService).revokeAllSessions(
                2L,
                SessionRevokeReason.ACCOUNT_DISABLED
        );

        verify(membershipRepository).findByUser_IdAndStatusForUpdate(
                2L,
                MembershipStatus.ACTIVE
        );

        verify(auditRecordService).record(
                eq(admin),
                eq(AuditAction.USER_ACCOUNT_STATUS_CHANGED),
                eq(AuditTargetType.USER),
                eq(2L),
                eq(new AuditTargetSnapshot(
                        "Người dùng đã ẩn danh",
                        "anonymized-2@anonymized.invalid",
                        AccountStatus.ANONYMIZED.name()
                )),
                isNull(),
                eq(Map.of(
                        "before", AccountStatus.DISABLED.name(),
                        "after", AccountStatus.ANONYMIZED.name()
                ))
        );

        verify(auditRecordService).record(
                eq(admin),
                eq(AuditAction.MEMBERSHIP_LEFT),
                eq(AuditTargetType.MEMBERSHIP),
                eq(31L),
                eq(new AuditTargetSnapshot(
                        "Người dùng đã ẩn danh",
                        "anonymized-2@anonymized.invalid",
                        "LEFT"
                )),
                isNull(),
                eq(Map.of(
                        "before", MembershipStatus.ACTIVE.name(),
                        "after", MembershipStatus.LEFT.name()
                ))
        );
    }

    // =========================================================
    // Test data helpers
    // =========================================================

    private User createUser(
            Long id,
            Role role,
            AccountStatus status
    ) {
        User user = new User();
        user.setId(id);
        user.setRole(role);
        user.setEmail("user" + id + "@example.com");
        user.setDisplayName("Test User " + id);
        user.setPasswordHash("passwordHash");
        user.setEmailVerified(true);
        user.setAccountStatus(status);
        return user;
    }

    private Role createRole(Long id, String name) {
        Role role = new Role();
        role.setId(id);
        role.setName(name);
        return role;
    }

    private Membership createActiveMembership(User user) {
        Membership membership = new Membership();
        membership.setUser(user);
        membership.setStatus(MembershipStatus.ACTIVE);
        return membership;
    }

    private ChangePasswordRequest createPasswordRequest(
            String currentPassword,
            String newPassword
    ) {
        ChangePasswordRequest request =
                mock(ChangePasswordRequest.class);

        lenient().when(request.currentPassword())
                .thenReturn(currentPassword);

        lenient().when(request.newPassword())
                .thenReturn(newPassword);

        return request;
    }

    private UpdateUserRoleRequest createRoleRequest(String role) {
        UpdateUserRoleRequest request =
                mock(UpdateUserRoleRequest.class);

        lenient().when(request.role()).thenReturn(role);

        return request;
    }

    private UpdateUserStatusRequest createStatusRequest(String status) {
        UpdateUserStatusRequest request =
                mock(UpdateUserStatusRequest.class);

        lenient().when(request.accountStatus()).thenReturn(status);

        return request;
    }
}
