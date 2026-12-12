package com.thienpm.footballclub.auth.service;

import com.thienpm.footballclub.auth.dto.*;
import com.thienpm.footballclub.auth.entity.UserSession;
import com.thienpm.footballclub.auth.enums.SessionRevokeReason;
import com.thienpm.footballclub.auth.exception.RefreshTokenReuseException;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.common.response.ApiResponse;
import com.thienpm.footballclub.config.properties.EmailVerificationProperties;
import com.thienpm.footballclub.config.properties.JwtProperties;
import com.thienpm.footballclub.membership.repository.MembershipRepository;
import com.thienpm.footballclub.user.dto.UserResponse;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.enums.AccountStatus;
import com.thienpm.footballclub.user.repository.RoleRepository;
import com.thienpm.footballclub.user.repository.UserRepository;
import com.thienpm.footballclub.user.support.AvatarUrlResolver;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.thienpm.footballclub.common.ratelimit.RateLimitKeyGenerator;
import com.thienpm.footballclub.common.ratelimit.RateLimitPolicy;
import com.thienpm.footballclub.common.ratelimit.RateLimitingService;
import com.thienpm.footballclub.config.properties.RateLimitProperties;

import java.util.Locale;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RateLimitKeyGenerator rateLimitKeyGenerator;

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final MembershipRepository membershipRepository;

    private final EmailVerificationService emailVerificationService;
    private final UserSessionService userSessionService;
    private final RefreshTokenService refreshTokenService;
    private final PasswordResetService passwordResetService;
    private final RateLimitingService rateLimitingService;

    private final EmailVerificationProperties emailVerificationProperties;
    private final JwtProperties jwtProperties;
    private final RateLimitProperties rateLimitProperties;

    private final AvatarUrlResolver avatarUrlResolver;

    @Transactional
    public ApiResponse<RegisterResponse> register(RegisterRequest request) {
        String email = normalizeEmail(request.email());

        // Kiểm tra email đã được đăng ký chưa
        if (userRepository.existsByEmail(email)) {
            throw new BusinessException(
                    BusinessErrorCode.EMAIL_ALREADY_EXISTS
            );
        }

        String hashedPassword = passwordEncoder.encode(request.password());

        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(hashedPassword);
        user.setDisplayName(request.displayName());
        user.setAccountStatus(AccountStatus.ACTIVE);
        user.setEmailVerified(false);

        user.setRole(
                roleRepository.findByName("USER")
                        .orElseThrow(() ->
                                new IllegalStateException("Default USER role not found")
                        )
        );

        if (request.phone() != null && !request.phone().isBlank()) {
            user.setPhone(request.phone().trim());
        }

        // Lưu user và xử lý vấn đề email trùng được đăng ký cũng lúc
        try {
            user = userRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException ex) {
            if (isEmailUniqueViolation(ex)) {
                throw new BusinessException(
                        BusinessErrorCode.EMAIL_ALREADY_EXISTS
                );
            }

            throw ex;
        }

        // Gửi email xác minh
        emailVerificationService.sendVerificationEmail(user);

        log.info(
                "User registered successfully. userId={}",
                user.getId()
        );

        RegisterResponse response = new RegisterResponse(
                user.getEmail(),
                emailVerificationProperties.expirationMinutes() * 60L,
                emailVerificationProperties.resendCooldownSeconds()
        );

        return ApiResponse.success(
                "Registration successful. Please check your email.",
                response
        );
    }

    @Transactional
    public AuthResult verifyEmailAndLogin(
            VerifyEmailRequest request,
            String deviceName,
            String userAgent,
            String ipAddress) {

        User user = emailVerificationService.verifyEmail(request.token());

        AuthResult result = createAuthResult(
                user,
                deviceName,
                userAgent,
                ipAddress
        );

        log.info(
                "Email verified and user logged in successfully. userId={}, sessionCreated=true",
                user.getId()
        );

        return result;
    }

    @Transactional
    public ApiResponse<Void> resendVerificationEmail(
            ResendVerificationRequest request
    ) {
        String email = normalizeEmail(request.email());

        // Rate Limit
        RateLimitProperties.ResendVerification config =
                rateLimitProperties.resendVerification();

        checkEmailRateLimit(
                "resend-verification",
                email,
                new RateLimitPolicy(
                        config.emailCapacity(),
                        config.emailRefillTokens(),
                        config.emailRefillDuration()
                )
        );

        Optional<User> optionalUser = userRepository.findByEmail(email);

        if (optionalUser.isEmpty() || optionalUser.get().isEmailVerified()) {
            return resendVerificationResponse();
        }

        emailVerificationService.sendVerificationEmail(optionalUser.get());

        return resendVerificationResponse();
    }

    @Transactional
    public AuthResult login(LoginRequest request, String deviceName, String userAgent, String ipAddress) {
        String email = normalizeEmail(request.email());

        // Rate Limit
        RateLimitProperties.Login config = rateLimitProperties.login();

        checkEmailRateLimit(
                "login",
                email,
                new RateLimitPolicy(
                        config.emailCapacity(),
                        config.emailRefillTokens(),
                        config.emailRefillDuration()
                )
        );

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> {
                    log.warn("Login failed: invalid credentials.");
                    return new BusinessException(BusinessErrorCode.INVALID_CREDENTIALS);
                });

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            log.warn("Login failed: invalid credentials. userId={}", user.getId());
            throw new BusinessException(BusinessErrorCode.INVALID_CREDENTIALS);
        }

        if (!user.isEmailVerified()) {
            log.warn("Login rejected: email not verified. userId={}", user.getId());
            throw new BusinessException(BusinessErrorCode.EMAIL_NOT_VERIFIED);
        }

        if (user.getAccountStatus() != AccountStatus.ACTIVE) {
            log.warn("Login rejected: account is not active. userId={}", user.getId());
            throw new BusinessException(BusinessErrorCode.ACCOUNT_DISABLED);
        }

        AuthResult result = createAuthResult(
                user,
                deviceName,
                userAgent,
                ipAddress
        );

        log.info(
                "User logged in successfully. userId={}",
                user.getId()
        );

        return result;
    }

    @Transactional(noRollbackFor = RefreshTokenReuseException.class)
    public TokenRefreshResult refreshAccessToken(String rawRefreshToken) {
        RefreshTokenRotationResult rotationResult = refreshTokenService.validateAndRotate(rawRefreshToken);

        String newAccessToken = jwtService.generateAccessToken(
                rotationResult.userId(),
                rotationResult.sessionId(),
                rotationResult.role()
        );

        log.info(
                "Access token refreshed successfully. userId={}, sessionId={}",
                rotationResult.userId(),
                rotationResult.sessionId()
        );

        return new TokenRefreshResult(
                newAccessToken,
                rotationResult.refreshToken()
        );
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        RefreshTokenSessionInfo sessionInfo =
                refreshTokenService.findSessionInfoForUpdate(rawRefreshToken);

        if (sessionInfo == null) {
            return;
        }

        userSessionService.revokeSession(
                sessionInfo.sessionId(),
                sessionInfo.userId(),
                SessionRevokeReason.LOGOUT
        );

        log.info(
                "User logged out. userId={}, sessionId={}",
                sessionInfo.userId(),
                sessionInfo.sessionId()
        );
    }

    @Transactional
    public void logoutAll(Long userId) {
        userSessionService.revokeAllSessions(
                userId,
                SessionRevokeReason.LOGOUT_ALL
        );

        log.info(
                "User logged out from all sessions. userId={}",
                userId
        );
    }

    @Transactional
    public void forgotPassword(String email) {
        String normalizedEmail = normalizeEmail(email);

        RateLimitProperties.ForgotPassword config =
                rateLimitProperties.forgotPassword();

        checkEmailRateLimit(
                "forgot-password",
                normalizedEmail,
                new RateLimitPolicy(
                        config.emailCapacity(),
                        config.emailRefillTokens(),
                        config.emailRefillDuration()
                )
        );

        userRepository.findByEmail(normalizedEmail)
                .ifPresent(passwordResetService::sendPasswordResetEmail);
    }

    @Transactional
    public void resetPassword(String rawToken, String newPassword) {

        User user = passwordResetService.validateAndConsumeToken(rawToken);

        user.setPasswordHash(passwordEncoder.encode(newPassword));

        userSessionService.revokeAllSessions(
                user.getId(),
                SessionRevokeReason.PASSWORD_CHANGED
        );

        log.info(
                "Password reset successfully. userId={}, sessionsRevoked=true",
                user.getId()
        );
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private AuthResult createAuthResult(
            User user,
            String deviceName,
            String userAgent,
            String ipAddress
    ) {
        // 1. Tạo session
        UserSession session = userSessionService.createSession(
                user,
                deviceName,
                userAgent,
                ipAddress
        );

        // Tạo refresh token và hash nó
        String refreshToken = refreshTokenService.createRefreshToken(session);

        // 3. Sinh access token
        String accessToken = jwtService.generateAccessToken(
                user.getId(),
                session.getId(),
                user.getRole().getName()
        );

        AuthResponse authResponse = buildAuthResponse(user, accessToken);

        return new AuthResult(authResponse, refreshToken);
    }

    private AuthResponse buildAuthResponse(User user, String accessToken) {
        // Xác định trạng thái membership
        String membershipStatus = membershipRepository
                .findFirstByUser_IdOrderByJoinedAtDescIdDesc(
                        user.getId()
                )
                .map(membership -> membership.getStatus().name())
                .orElse(null);

        UserResponse userResponse = new UserResponse(
                user.getId(),
                user.getEmail(),
                user.getDisplayName(),
                avatarUrlResolver.resolve(user),
                user.getRole().getName(),
                user.getPhone(),
                membershipStatus
        );

        return new AuthResponse(
                accessToken,
                "Bearer",
                jwtProperties.accessTokenExpirationMinutes() * 60L,
                userResponse
        );
    }

    private ApiResponse<Void> resendVerificationResponse() {
        return ApiResponse.success(
                "Nếu tài khoản cần xác thực email, hướng dẫn xác thực sẽ được gửi đến địa chỉ email đã đăng ký.",
                null
        );
    }

    private void checkEmailRateLimit(
            String endpoint,
            String email,
            RateLimitPolicy policy
    ) {
        String key = rateLimitKeyGenerator.emailKey(endpoint, email);

        boolean allowed = rateLimitingService.allowRequest(key, policy);

        if (!allowed) {
            log.warn(
                    "Rate limit exceeded. endpoint={}",
                    endpoint
            );

            throw new BusinessException(BusinessErrorCode.TOO_MANY_REQUESTS);
        }
    }

    private boolean isEmailUniqueViolation(DataIntegrityViolationException ex) {
        Throwable cause = ex;

        while (cause != null) {
            if (cause instanceof ConstraintViolationException cve) {
                String constraintName = cve.getConstraintName();

                if (constraintName != null
                        && constraintName.endsWith("uk_users_email")) {
                    return true;
                }
            }

            cause = cause.getCause();
        }

        return false;
    }
}
