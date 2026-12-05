
package com.thienpm.footballclub.integration.auth.service;

import com.thienpm.footballclub.auth.dto.*;
import com.thienpm.footballclub.auth.entity.RefreshToken;
import com.thienpm.footballclub.auth.entity.UserSession;
import com.thienpm.footballclub.auth.repository.RefreshTokenRepository;
import com.thienpm.footballclub.auth.repository.UserSessionRepository;
import com.thienpm.footballclub.auth.service.AuthService;
import com.thienpm.footballclub.auth.service.EmailVerificationService;
import com.thienpm.footballclub.auth.service.PasswordResetService;
import com.thienpm.footballclub.auth.service.RefreshTokenService;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.common.ratelimit.RateLimitPolicy;
import com.thienpm.footballclub.common.ratelimit.RateLimitingService;
import com.thienpm.footballclub.config.properties.RateLimitProperties;
import com.thienpm.footballclub.user.entity.Role;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.enums.AccountStatus;
import com.thienpm.footballclub.user.repository.RoleRepository;
import com.thienpm.footballclub.user.repository.UserRepository;

import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class AuthServiceIntegrationTest {

    @Autowired
    private AuthService authService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private UserSessionRepository userSessionRepository;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private RefreshTokenService refreshTokenService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @MockitoBean
    private EmailVerificationService emailVerificationService;

    @MockitoBean
    private PasswordResetService passwordResetService;

    @MockitoBean
    private RateLimitingService rateLimitingService;

    @MockitoBean
    private RateLimitProperties rateLimitProperties;

    // ==================== register() ====================

    @Test
    void shouldRegisterUserSuccessfully() {
        String email = " Register-" + UUID.randomUUID() + "@TEST.COM ";

        RegisterRequest request = new RegisterRequest(
                email,
                "StrongPassword123!",
                "Integration User",
                null
        );

        var response = authService.register(request);

        assertNotNull(response);

        String normalizedEmail = email.trim().toLowerCase();

        User savedUser = userRepository.findByEmail(normalizedEmail)
                .orElseThrow();

        assertEquals(normalizedEmail, savedUser.getEmail());
        assertEquals("Integration User", savedUser.getDisplayName());
        assertEquals("USER", savedUser.getRole().getName());
        assertEquals(AccountStatus.ACTIVE, savedUser.getAccountStatus());
        assertFalse(savedUser.isEmailVerified());

        assertTrue(passwordEncoder.matches(
                "StrongPassword123!",
                savedUser.getPasswordHash()
        ));

        verify(emailVerificationService)
                .sendVerificationEmail(savedUser);
    }

    @Test
    void shouldRejectRegistrationWhenEmailAlreadyExists() {
        User existingUser = createPersistedUser(
                "duplicate-" + UUID.randomUUID() + "@test.com",
                true,
                AccountStatus.ACTIVE
        );

        RegisterRequest request = new RegisterRequest(
                existingUser.getEmail(),
                "StrongPassword123!",
                "New User",
                null
        );

        long userCountBefore = userRepository.count();

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> authService.register(request)
        );

        assertEquals(
                BusinessErrorCode.EMAIL_ALREADY_EXISTS,
                exception.getErrorCode()
        );

        assertEquals(userCountBefore, userRepository.count());

        verify(emailVerificationService, never())
                .sendVerificationEmail(any(User.class));
    }

    // ==================== verifyEmailAndLogin() ====================

    @Test
    void shouldVerifyEmailAndLoginSuccessfully() {
        User user = createPersistedUser(
                "verify-" + UUID.randomUUID() + "@test.com",
                false,
                AccountStatus.ACTIVE
        );

        when(emailVerificationService.verifyEmail("valid-token"))
                .thenAnswer(invocation -> {
                    user.setEmailVerified(true);
                    return user;
                });

        VerifyEmailRequest request = new VerifyEmailRequest("valid-token");

        var result = authService.verifyEmailAndLogin(
                request,
                "Integration Test Device",
                "Integration Test User Agent",
                "127.0.0.1"
        );

        assertNotNull(result);
        assertNotNull(result.authResponse());
        assertNotNull(result.refreshToken());

        verify(emailVerificationService).verifyEmail("valid-token");

        var sessions = userSessionRepository.findAllByUser_Id(user.getId());

        assertEquals(1, sessions.size());

        UserSession session = sessions.getFirst();

        assertEquals(user.getId(), session.getUser().getId());

        var refreshTokens = refreshTokenRepository.findAll();

        assertTrue(refreshTokens.stream().anyMatch(token ->
                token.getSession().getId().equals(session.getId())
        ));
    }

    // ==================== resendVerificationEmail() ====================

    @Test
    void shouldResendVerificationEmailForUnverifiedUser() {
        configureResendVerificationRateLimit(true);

        User user = createPersistedUser(
                "resend-" + UUID.randomUUID() + "@test.com",
                false,
                AccountStatus.ACTIVE
        );

        ResendVerificationRequest request =
                new ResendVerificationRequest(user.getEmail());

        var response = authService.resendVerificationEmail(request);

        assertNotNull(response);

        verify(emailVerificationService).sendVerificationEmail(user);

        verify(rateLimitingService)
                .allowRequest(anyString(), any(RateLimitPolicy.class));
    }

    @Test
    void shouldReturnGenericResponseWhenResendEmailForUnknownUser() {
        configureResendVerificationRateLimit(true);

        ResendVerificationRequest request =
                new ResendVerificationRequest(
                        "unknown-" + UUID.randomUUID() + "@test.com"
                );

        var response = authService.resendVerificationEmail(request);

        assertNotNull(response);

        verify(emailVerificationService, never())
                .sendVerificationEmail(any(User.class));
    }

    // ==================== login() ====================

    @Test
    void shouldLoginSuccessfullyAndCreateSession() {
        configureLoginRateLimit(true);

        User user = createPersistedUser(
                "login-" + UUID.randomUUID() + "@test.com",
                true,
                AccountStatus.ACTIVE
        );

        user.setPasswordHash(
                passwordEncoder.encode("StrongPassword123!")
        );

        userRepository.saveAndFlush(user);

        LoginRequest request = new LoginRequest(
                user.getEmail(),
                "StrongPassword123!"
        );

        var result = authService.login(
                request,
                "Integration Test Device",
                "Integration Test User Agent",
                "127.0.0.1"
        );

        assertNotNull(result);
        assertNotNull(result.authResponse());
        assertNotNull(result.refreshToken());

        var sessions = userSessionRepository.findAllByUser_Id(user.getId());

        assertEquals(1, sessions.size());

        UserSession session = sessions.getFirst();

        assertEquals(user.getId(), session.getUser().getId());
        assertEquals("Integration Test Device", session.getDeviceName());
        assertNotNull(session.getExpiresAt());

        var refreshTokens = refreshTokenRepository.findAll();

        RefreshToken savedToken = refreshTokens.stream()
                .filter(token -> token.getSession().getId()
                        .equals(session.getId()))
                .findFirst()
                .orElseThrow();

        assertNotNull(savedToken.getTokenHash());
        assertNotNull(savedToken.getExpiresAt());
    }

    @Test
    void shouldRejectLoginWhenEmailDoesNotExist() {
        configureLoginRateLimit(true);

        long sessionCountBefore = userSessionRepository.count();

        LoginRequest request = new LoginRequest(
                "unknown-" + UUID.randomUUID() + "@test.com",
                "StrongPassword123!"
        );

        assertThrows(
                BusinessException.class,
                () -> authService.login(
                        request,
                        "Chrome",
                        "Test User Agent",
                        "127.0.0.1"
                )
        );

        // Không có session mới được tạo.
        assertEquals(sessionCountBefore, userSessionRepository.count());
    }

    @Test
    void shouldRejectLoginWhenPasswordIsIncorrect() {
        configureLoginRateLimit(true);

        User user = createPersistedUser(
                "wrong-password-" + UUID.randomUUID() + "@test.com",
                true,
                AccountStatus.ACTIVE
        );

        user.setPasswordHash(
                passwordEncoder.encode("CorrectPassword123!")
        );

        userRepository.saveAndFlush(user);

        LoginRequest request = new LoginRequest(
                user.getEmail(),
                "WrongPassword123!"
        );

        assertThrows(
                BusinessException.class,
                () -> authService.login(
                        request,
                        "Chrome",
                        "Test User Agent",
                        "127.0.0.1"
                )
        );

        assertTrue(
                userSessionRepository.findAllByUser_Id(user.getId()).isEmpty()
        );
    }

    @Test
    void shouldRejectLoginWhenEmailIsNotVerified() {
        configureLoginRateLimit(true);

        User user = createPersistedUser(
                "unverified-" + UUID.randomUUID() + "@test.com",
                false,
                AccountStatus.ACTIVE
        );

        user.setPasswordHash(
                passwordEncoder.encode("StrongPassword123!")
        );

        userRepository.saveAndFlush(user);

        LoginRequest request = new LoginRequest(
                user.getEmail(),
                "StrongPassword123!"
        );

        assertThrows(
                BusinessException.class,
                () -> authService.login(
                        request,
                        "Chrome",
                        "Test User Agent",
                        "127.0.0.1"
                )
        );

        assertTrue(
                userSessionRepository.findAllByUser_Id(user.getId()).isEmpty()
        );
    }

    @Test
    void shouldRejectLoginWhenAccountIsDisabled() {
        configureLoginRateLimit(true);

        User user = createPersistedUser(
                "disabled-" + UUID.randomUUID() + "@test.com",
                true,
                AccountStatus.DISABLED
        );

        user.setPasswordHash(
                passwordEncoder.encode("StrongPassword123!")
        );

        userRepository.saveAndFlush(user);

        LoginRequest request = new LoginRequest(
                user.getEmail(),
                "StrongPassword123!"
        );

        assertThrows(
                BusinessException.class,
                () -> authService.login(
                        request,
                        "Chrome",
                        "Test User Agent",
                        "127.0.0.1"
                )
        );

        assertTrue(
                userSessionRepository.findAllByUser_Id(user.getId()).isEmpty()
        );
    }

    @Test
    void shouldRejectLoginWhenRateLimitIsExceeded() {
        configureLoginRateLimit(false);

        long sessionCountBefore = userSessionRepository.count();

        LoginRequest request = new LoginRequest(
                "rate-limit-" + UUID.randomUUID() + "@test.com",
                "StrongPassword123!"
        );

        assertThrows(
                BusinessException.class,
                () -> authService.login(
                        request,
                        "Chrome",
                        "Test User Agent",
                        "127.0.0.1"
                )
        );

        // Rate limit bị từ chối nên không tạo session mới.
        assertEquals(sessionCountBefore, userSessionRepository.count());
    }

    // ==================== logout() ====================

    @Test
    void shouldLogoutCurrentSession() {
        configureLoginRateLimit(true);

        User user = createPersistedUser(
                "logout-" + UUID.randomUUID() + "@test.com",
                true,
                AccountStatus.ACTIVE
        );

        user.setPasswordHash(
                passwordEncoder.encode("StrongPassword123!")
        );

        userRepository.saveAndFlush(user);

        var loginResult = authService.login(
                new LoginRequest(
                        user.getEmail(),
                        "StrongPassword123!"
                ),
                "Chrome",
                "Test User Agent",
                "127.0.0.1"
        );

        String rawRefreshToken = loginResult.refreshToken();

        var sessionInfo = refreshTokenService.findSessionInfoForUpdate(
                rawRefreshToken
        );

        assertNotNull(sessionInfo);

        Long sessionId = sessionInfo.sessionId();

        // Act
        authService.logout(rawRefreshToken);

        // Assert: session vẫn tồn tại nhưng đã bị revoke.
        UserSession revokedSession = userSessionRepository.findById(sessionId)
                .orElseThrow();

        assertNotNull(revokedSession.getRevokedAt());
    }

    @Test
    void shouldIgnoreLogoutWhenSessionDoesNotExist() {
        assertDoesNotThrow(
                () -> authService.logout(
                        "unknown-refresh-token-" + UUID.randomUUID()
                )
        );
    }

    // ==================== logoutAll() ====================

    @Test
    void shouldLogoutAllSessions() {
        configureLoginRateLimit(true);

        User user = createPersistedUser(
                "logout-all-" + UUID.randomUUID() + "@test.com",
                true,
                AccountStatus.ACTIVE
        );

        user.setPasswordHash(
                passwordEncoder.encode("StrongPassword123!")
        );

        userRepository.saveAndFlush(user);

        authService.login(
                new LoginRequest(
                        user.getEmail(),
                        "StrongPassword123!"
                ),
                "Chrome",
                "First Device",
                "127.0.0.1"
        );

        authService.login(
                new LoginRequest(
                        user.getEmail(),
                        "StrongPassword123!"
                ),
                "Firefox",
                "Second Device",
                "127.0.0.1"
        );

        List<UserSession> sessionsBefore =
                userSessionRepository.findAllByUser_Id(user.getId());

        assertEquals(2, sessionsBefore.size());

        // Act
        authService.logoutAll(user.getId());

        // Assert: tất cả session của user đều bị revoke.
        List<UserSession> sessionsAfter =
                userSessionRepository.findAllByUser_Id(user.getId());

        assertEquals(2, sessionsAfter.size());

        assertTrue(
                sessionsAfter.stream()
                        .allMatch(session -> session.getRevokedAt() != null)
        );
    }

    // ==================== forgotPassword() ====================

    @Test
    void shouldSendPasswordResetEmailForExistingUser() {
        configureForgotPasswordRateLimit(true);

        User user = createPersistedUser(
                "forgot-" + UUID.randomUUID() + "@test.com",
                true,
                AccountStatus.ACTIVE
        );

        authService.forgotPassword(user.getEmail());

        verify(passwordResetService).sendPasswordResetEmail(user);

        verify(rateLimitingService)
                .allowRequest(anyString(), any(RateLimitPolicy.class));
    }

    @Test
    void shouldIgnoreForgotPasswordWhenEmailDoesNotExist() {
        configureForgotPasswordRateLimit(true);

        String unknownEmail =
                "unknown-" + UUID.randomUUID() + "@test.com";

        assertDoesNotThrow(
                () -> authService.forgotPassword(unknownEmail)
        );

        verify(passwordResetService, never())
                .sendPasswordResetEmail(any(User.class));
    }

    // ==================== resetPassword() ====================

    @Test
    void shouldResetPasswordSuccessfully() {
        configureLoginRateLimit(true);

        User user = createPersistedUser(
                "reset-" + UUID.randomUUID() + "@test.com",
                true,
                AccountStatus.ACTIVE
        );

        user.setPasswordHash(
                passwordEncoder.encode("OldPassword123!")
        );

        userRepository.saveAndFlush(user);

        // Tạo session trước khi reset password.
        var loginResult = authService.login(
                new LoginRequest(
                        user.getEmail(),
                        "OldPassword123!"
                ),
                "Chrome",
                "Test User Agent",
                "127.0.0.1"
        );

        var sessionInfo = refreshTokenService.findSessionInfoForUpdate(
                loginResult.refreshToken()
        );

        assertNotNull(sessionInfo);

        Long sessionId = sessionInfo.sessionId();

        when(passwordResetService.validateAndConsumeToken("valid-reset-token"))
                .thenReturn(user);

        // Act
        authService.resetPassword(
                "valid-reset-token",
                "NewPassword123!"
        );

        // Assert
        verify(passwordResetService)
                .validateAndConsumeToken("valid-reset-token");

        User updatedUser = userRepository.findById(user.getId())
                .orElseThrow();

        assertTrue(passwordEncoder.matches(
                "NewPassword123!",
                updatedUser.getPasswordHash()
        ));

        assertFalse(passwordEncoder.matches(
                "OldPassword123!",
                updatedUser.getPasswordHash()
        ));

        // Session cũ vẫn tồn tại để audit nhưng đã bị revoke.
        UserSession revokedSession = userSessionRepository.findById(sessionId)
                .orElseThrow();

        assertNotNull(revokedSession.getRevokedAt());
    }

    // ==================== Test Helpers ====================

    private User createPersistedUser(
            String email,
            boolean emailVerified,
            AccountStatus accountStatus
    ) {
        Role role = roleRepository.findByName("USER")
                .orElseThrow();

        User user = new User();

        user.setRole(role);
        user.setEmail(email);
        user.setDisplayName("Integration Test User");
        user.setPasswordHash(
                passwordEncoder.encode("StrongPassword123!")
        );
        user.setEmailVerified(emailVerified);
        user.setAccountStatus(accountStatus);

        return userRepository.saveAndFlush(user);
    }

    private void configureLoginRateLimit(boolean allowed) {
        RateLimitProperties.Login config =
                mock(RateLimitProperties.Login.class);

        when(rateLimitProperties.login())
                .thenReturn(config);

        when(config.emailCapacity())
                .thenReturn(10);

        when(config.emailRefillTokens())
                .thenReturn(10);

        when(config.emailRefillDuration())
                .thenReturn(Duration.ofMinutes(1));

        when(rateLimitingService.allowRequest(
                anyString(),
                any(RateLimitPolicy.class)
        )).thenReturn(allowed);
    }

    private void configureResendVerificationRateLimit(boolean allowed) {
        RateLimitProperties.ResendVerification config =
                mock(RateLimitProperties.ResendVerification.class);

        when(rateLimitProperties.resendVerification())
                .thenReturn(config);

        when(config.emailCapacity())
                .thenReturn(10);

        when(config.emailRefillTokens())
                .thenReturn(10);

        when(config.emailRefillDuration())
                .thenReturn(Duration.ofMinutes(1));

        when(rateLimitingService.allowRequest(
                anyString(),
                any(RateLimitPolicy.class)
        )).thenReturn(allowed);
    }

    private void configureForgotPasswordRateLimit(boolean allowed) {
        RateLimitProperties.ForgotPassword config =
                mock(RateLimitProperties.ForgotPassword.class);

        when(rateLimitProperties.forgotPassword())
                .thenReturn(config);

        when(config.emailCapacity())
                .thenReturn(10);

        when(config.emailRefillTokens())
                .thenReturn(10);

        when(config.emailRefillDuration())
                .thenReturn(Duration.ofMinutes(1));

        when(rateLimitingService.allowRequest(
                anyString(),
                any(RateLimitPolicy.class)
        )).thenReturn(allowed);
    }
}
