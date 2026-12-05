
package com.thienpm.footballclub.auth.service;

import com.thienpm.footballclub.auth.dto.*;
import com.thienpm.footballclub.auth.entity.UserSession;
import com.thienpm.footballclub.auth.enums.SessionRevokeReason;
import com.thienpm.footballclub.auth.exception.RefreshTokenReuseException;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.common.ratelimit.RateLimitKeyGenerator;
import com.thienpm.footballclub.common.ratelimit.RateLimitPolicy;
import com.thienpm.footballclub.common.ratelimit.RateLimitingService;
import com.thienpm.footballclub.config.properties.EmailVerificationProperties;
import com.thienpm.footballclub.config.properties.JwtProperties;
import com.thienpm.footballclub.config.properties.RateLimitProperties;
import com.thienpm.footballclub.membership.repository.MembershipRepository;
import com.thienpm.footballclub.user.entity.Role;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.enums.AccountStatus;
import com.thienpm.footballclub.user.repository.RoleRepository;
import com.thienpm.footballclub.user.repository.UserRepository;

import com.thienpm.footballclub.user.support.AvatarUrlResolver;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Duration;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @Mock
    private RateLimitKeyGenerator rateLimitKeyGenerator;

    @Mock
    private UserRepository userRepository;

    @Mock
    private RoleRepository roleRepository;

    @Mock
    private MembershipRepository membershipRepository;

    @Mock
    private EmailVerificationService emailVerificationService;

    @Mock
    private UserSessionService userSessionService;

    @Mock
    private RefreshTokenService refreshTokenService;

    @Mock
    private PasswordResetService passwordResetService;

    @Mock
    private RateLimitingService rateLimitingService;

    @Mock
    private EmailVerificationProperties emailVerificationProperties;

    @Mock
    private JwtProperties jwtProperties;

    @Mock
    private RateLimitProperties rateLimitProperties;

    @Mock
    private AvatarUrlResolver avatarUrlResolver;

    @InjectMocks
    private AuthService authService;

    // ==================== register() ====================

    /**
     * Trường hợp:
     * Người dùng đăng ký bằng email hợp lệ chưa tồn tại.
     *
     * Kết quả mong đợi:
     * - Email được chuẩn hóa.
     * - Password được mã hóa trước khi lưu.
     * - User được gán role USER.
     * - User được lưu với trạng thái chưa xác minh email.
     * - Email xác minh được gửi sau khi lưu user.
     */
    @Test
    void shouldRegisterUserSuccessfully() {
        RegisterRequest request = new RegisterRequest(
                "  NewUser@Test.com  ",
                "Password123!",
                "New User",
                null
        );

        Role userRole = mock(Role.class);

        when(userRepository.existsByEmail("newuser@test.com"))
                .thenReturn(false);

        when(roleRepository.findByName("USER"))
                .thenReturn(Optional.of(userRole));

        when(passwordEncoder.encode("Password123!"))
                .thenReturn("hashed-password");

        when(userRepository.saveAndFlush(any(User.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        when(emailVerificationProperties.expirationMinutes())
                .thenReturn(15L);

        when(emailVerificationProperties.resendCooldownSeconds())
                .thenReturn(60L);

        authService.register(request);

        verify(userRepository).saveAndFlush(argThat(user ->
                "newuser@test.com".equals(user.getEmail())
                        && "hashed-password".equals(user.getPasswordHash())
                        && "New User".equals(user.getDisplayName())
                        && user.getRole() == userRole
                        && user.getAccountStatus() == AccountStatus.ACTIVE
                        && !user.isEmailVerified()
        ));

        verify(emailVerificationService)
                .sendVerificationEmail(any(User.class));
    }

    /**
     * Trường hợp:
     * Email đăng ký đã tồn tại trong database.
     *
     * Kết quả mong đợi:
     * - Ném BusinessException.
     * - Không lưu user mới.
     * - Không gửi email xác minh.
     */
    @Test
    void shouldRejectRegistrationWhenEmailAlreadyExists() {
        RegisterRequest request = new RegisterRequest(
                "existing@test.com",
                "Password123!",
                "Existing User",
                null
        );

        when(userRepository.existsByEmail("existing@test.com"))
                .thenReturn(true);

        assertThrows(
                BusinessException.class,
                () -> authService.register(request)
        );

        verify(userRepository, never())
                .saveAndFlush(any(User.class));

        verify(emailVerificationService, never())
                .sendVerificationEmail(any(User.class));
    }

    // ==================== login() ====================

    /**
     * Trường hợp:
     * User có thông tin đăng nhập hợp lệ.
     *
     * Kết quả mong đợi:
     * - Session được tạo.
     * - Refresh token và access token được tạo.
     * - AuthResult được trả về.
     */
    @Test
    void shouldLoginSuccessfully() {
        LoginRequest request = new LoginRequest(
                "  USER@Test.com ",
                "Password123!"
        );

        User user = createActiveVerifiedUser();
        UserSession session = mock(UserSession.class);

        when(userRepository.findByEmail("user@test.com"))
                .thenReturn(Optional.of(user));

        when(passwordEncoder.matches(
                "Password123!",
                "hashed-password"
        )).thenReturn(true);

        when(userSessionService.createSession(
                eq(user),
                any(),
                any(),
                any()
        )).thenReturn(session);

        when(session.getId()).thenReturn(100L);

        when(refreshTokenService.createRefreshToken(session))
                .thenReturn("raw-refresh-token");

        when(jwtService.generateAccessToken(
                user.getId(),
                session.getId(),
                user.getRole().getName()
        )).thenReturn("access-token");

        when(jwtProperties.accessTokenExpirationMinutes())
                .thenReturn(15L);

        when(membershipRepository
                .findFirstByUser_IdOrderByJoinedAtDescIdDesc(user.getId()))
                .thenReturn(Optional.empty());

        when(avatarUrlResolver.resolve(any(User.class)))
                .thenReturn("https://example.com/avatar.webp");

        stubLoginRateLimit(true);

        AuthResult result = authService.login(
                request,
                "Chrome",
                "Test User Agent",
                "127.0.0.1"
        );

        assertNotNull(result);
        assertNotNull(result.authResponse());
        assertEquals("raw-refresh-token", result.refreshToken());

        verify(userSessionService).createSession(
                user,
                "Chrome",
                "Test User Agent",
                "127.0.0.1"
        );

        verify(refreshTokenService).createRefreshToken(session);

        verify(jwtService).generateAccessToken(
                user.getId(),
                session.getId(),
                user.getRole().getName()
        );
    }

    /**
     * Trường hợp:
     * Email không tồn tại trong database.
     *
     * Kết quả mong đợi:
     * - Ném BusinessException.
     * - Không tạo session.
     */
    @Test
    void shouldRejectLoginWhenEmailDoesNotExist() {
        LoginRequest request = new LoginRequest(
                "unknown@test.com",
                "Password123!"
        );

        when(userRepository.findByEmail("unknown@test.com"))
                .thenReturn(Optional.empty());

        stubLoginRateLimit(true);

        assertThrows(
                BusinessException.class,
                () -> authService.login(
                        request,
                        "Chrome",
                        "Test User Agent",
                        "127.0.0.1"
                )
        );

        verify(userSessionService, never()).createSession(
                any(),
                any(),
                any(),
                any()
        );

        verify(refreshTokenService, never())
                .createRefreshToken(any());
    }

    /**
     * Trường hợp:
     * Password đăng nhập không chính xác.
     *
     * Kết quả mong đợi:
     * - Ném BusinessException.
     * - Không tạo session.
     */
    @Test
    void shouldRejectLoginWhenPasswordIsIncorrect() {
        LoginRequest request = new LoginRequest(
                "user@test.com",
                "WrongPassword!"
        );

        User user = createActiveVerifiedUser();

        when(userRepository.findByEmail("user@test.com"))
                .thenReturn(Optional.of(user));

        when(passwordEncoder.matches(
                "WrongPassword!",
                "hashed-password"
        )).thenReturn(false);

        stubLoginRateLimit(true);

        assertThrows(
                BusinessException.class,
                () -> authService.login(
                        request,
                        "Chrome",
                        "Test User Agent",
                        "127.0.0.1"
                )
        );

        verify(userSessionService, never()).createSession(
                any(),
                any(),
                any(),
                any()
        );
    }

    /**
     * Trường hợp:
     * Email chưa được xác minh.
     *
     * Kết quả mong đợi:
     * - Ném BusinessException.
     * - Không tạo session.
     */
    @Test
    void shouldRejectLoginWhenEmailIsNotVerified() {
        LoginRequest request = new LoginRequest(
                "user@test.com",
                "Password123!"
        );

        User user = createActiveVerifiedUser();
        user.setEmailVerified(false);

        when(userRepository.findByEmail("user@test.com"))
                .thenReturn(Optional.of(user));

        when(passwordEncoder.matches(
                "Password123!",
                "hashed-password"
        )).thenReturn(true);

        stubLoginRateLimit(true);

        assertThrows(
                BusinessException.class,
                () -> authService.login(
                        request,
                        "Chrome",
                        "Test User Agent",
                        "127.0.0.1"
                )
        );

        verify(userSessionService, never()).createSession(
                any(),
                any(),
                any(),
                any()
        );
    }

    /**
     * Trường hợp:
     * Tài khoản đã bị vô hiệu hóa.
     *
     * Kết quả mong đợi:
     * - Ném BusinessException.
     * - Không tạo session.
     */
    @Test
    void shouldRejectLoginWhenAccountIsDisabled() {
        LoginRequest request = new LoginRequest(
                "user@test.com",
                "Password123!"
        );

        User user = createActiveVerifiedUser();
        user.setAccountStatus(AccountStatus.DISABLED);

        when(userRepository.findByEmail("user@test.com"))
                .thenReturn(Optional.of(user));

        when(passwordEncoder.matches(
                "Password123!",
                "hashed-password"
        )).thenReturn(true);

        stubLoginRateLimit(true);

        assertThrows(
                BusinessException.class,
                () -> authService.login(
                        request,
                        "Chrome",
                        "Test User Agent",
                        "127.0.0.1"
                )
        );

        verify(userSessionService, never()).createSession(
                any(),
                any(),
                any(),
                any()
        );
    }

    /**
     * Trường hợp:
     * Request đăng nhập vượt quá giới hạn rate limit.
     *
     * Kết quả mong đợi:
     * - Ném BusinessException.
     * - Không truy vấn user.
     * - Không tạo session.
     */
    @Test
    void shouldRejectLoginWhenRateLimitIsExceeded() {
        LoginRequest request = new LoginRequest(
                "user@test.com",
                "Password123!"
        );

        stubLoginRateLimit(false);

        assertThrows(
                BusinessException.class,
                () -> authService.login(
                        request,
                        "Chrome",
                        "Test User Agent",
                        "127.0.0.1"
                )
        );

        verify(userRepository, never())
                .findByEmail(anyString());

        verify(userSessionService, never()).createSession(
                any(),
                any(),
                any(),
                any()
        );
    }

    // ==================== refreshAccessToken() ====================

    /**
     * Trường hợp:
     * Refresh token hợp lệ và được xoay thành công.
     *
     * Kết quả mong đợi:
     * - RefreshTokenService thực hiện xoay token.
     * - Access token mới được tạo.
     * - TokenRefreshResult chứa token mới.
     */
    @Test
    void shouldRefreshAccessTokenSuccessfully() {
        RefreshTokenRotationResult rotationResult =
                mock(RefreshTokenRotationResult.class);

        when(refreshTokenService.validateAndRotate("old-refresh-token"))
                .thenReturn(rotationResult);

        when(rotationResult.userId()).thenReturn(10L);
        when(rotationResult.sessionId()).thenReturn(20L);
        when(rotationResult.role()).thenReturn("USER");
        when(rotationResult.refreshToken())
                .thenReturn("new-refresh-token");

        when(jwtService.generateAccessToken(10L, 20L, "USER"))
                .thenReturn("new-access-token");

        TokenRefreshResult result =
                authService.refreshAccessToken("old-refresh-token");

        assertEquals("new-access-token", result.accessToken());
        assertEquals("new-refresh-token", result.refreshToken());

        verify(refreshTokenService)
                .validateAndRotate("old-refresh-token");

        verify(jwtService).generateAccessToken(10L, 20L, "USER");
    }

    /**
     * Trường hợp:
     * Refresh token đã bị sử dụng lại.
     *
     * Kết quả mong đợi:
     * - Exception được truyền ra ngoài.
     * - Không tạo access token mới.
     */
    @Test
    void shouldRejectRefreshTokenReuse() {
        RefreshTokenReuseException exception =
                mock(RefreshTokenReuseException.class);

        when(refreshTokenService.validateAndRotate("reused-token"))
                .thenThrow(exception);

        assertThrows(
                RefreshTokenReuseException.class,
                () -> authService.refreshAccessToken("reused-token")
        );

        verify(jwtService, never())
                .generateAccessToken(anyLong(), anyLong(), anyString());
    }

    // ==================== logout() ====================

    /**
     * Trường hợp:
     * Refresh token thuộc một session hợp lệ.
     *
     * Kết quả mong đợi:
     * - Session được thu hồi với lý do LOGOUT.
     */
    @Test
    void shouldLogoutCurrentSession() {
        RefreshTokenSessionInfo sessionInfo =
                mock(RefreshTokenSessionInfo.class);

        when(refreshTokenService.findSessionInfoForUpdate("refresh-token"))
                .thenReturn(sessionInfo);

        when(sessionInfo.sessionId()).thenReturn(20L);
        when(sessionInfo.userId()).thenReturn(10L);

        authService.logout("refresh-token");

        verify(userSessionService).revokeSession(
                20L,
                10L,
                SessionRevokeReason.LOGOUT
        );
    }

    /**
     * Trường hợp:
     * Refresh token không tìm thấy session.
     *
     * Kết quả mong đợi:
     * - Logout kết thúc bình thường.
     * - Không thu hồi session nào.
     */
    @Test
    void shouldIgnoreLogoutWhenSessionDoesNotExist() {
        when(refreshTokenService.findSessionInfoForUpdate("unknown-token"))
                .thenReturn(null);

        assertDoesNotThrow(
                () -> authService.logout("unknown-token")
        );

        verify(userSessionService, never())
                .revokeSession(anyLong(), anyLong(), any());
    }

    // ==================== logoutAll() ====================

    /**
     * Trường hợp:
     * Người dùng đăng xuất khỏi tất cả thiết bị.
     *
     * Kết quả mong đợi:
     * - Tất cả session của user được thu hồi.
     * - Lý do thu hồi là LOGOUT_ALL.
     */
    @Test
    void shouldLogoutAllSessions() {
        authService.logoutAll(10L);

        verify(userSessionService).revokeAllSessions(
                10L,
                SessionRevokeReason.LOGOUT_ALL
        );
    }

    // ==================== resetPassword() ====================

    /**
     * Trường hợp:
     * Người dùng reset password bằng token hợp lệ.
     *
     * Kết quả mong đợi:
     * - Token reset được xác thực và tiêu thụ.
     * - Password mới được mã hóa và cập nhật.
     * - Tất cả session bị thu hồi với lý do PASSWORD_CHANGED.
     */
    @Test
    void shouldResetPasswordSuccessfully() {
        User user = mock(User.class);

        when(user.getId()).thenReturn(10L);

        when(passwordResetService.validateAndConsumeToken("reset-token"))
                .thenReturn(user);

        when(passwordEncoder.encode("NewPassword123!"))
                .thenReturn("new-hashed-password");

        authService.resetPassword(
                "reset-token",
                "NewPassword123!"
        );

        verify(passwordResetService)
                .validateAndConsumeToken("reset-token");

        verify(user).setPasswordHash("new-hashed-password");

        verify(userSessionService).revokeAllSessions(
                10L,
                SessionRevokeReason.PASSWORD_CHANGED
        );
    }

    // ==================== Test Helper ====================

    private User createActiveVerifiedUser() {
        User user = new User();

        user.setEmail("user@test.com");
        user.setDisplayName("Test User");
        user.setPasswordHash("hashed-password");
        user.setEmailVerified(true);
        user.setAccountStatus(AccountStatus.ACTIVE);

        Role role = mock(Role.class);
        user.setRole(role);

        return user;
    }

    private void stubLoginRateLimit(boolean allowed) {
        RateLimitProperties.Login loginConfig =
                mock(RateLimitProperties.Login.class);

        when(rateLimitProperties.login())
                .thenReturn(loginConfig);

        when(loginConfig.emailCapacity())
                .thenReturn(10);

        when(loginConfig.emailRefillTokens())
                .thenReturn(1);

        when(loginConfig.emailRefillDuration())
                .thenReturn(Duration.ofMinutes(1));

        when(rateLimitKeyGenerator.emailKey(
                anyString(),
                anyString()
        )).thenReturn("test-rate-limit-key");

        when(rateLimitingService.allowRequest(
                anyString(),
                any(RateLimitPolicy.class)
        )).thenReturn(allowed);
    }
}
