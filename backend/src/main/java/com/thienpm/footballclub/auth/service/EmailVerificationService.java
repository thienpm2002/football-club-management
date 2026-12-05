package com.thienpm.footballclub.auth.service;

import com.thienpm.footballclub.auth.entity.EmailVerificationToken;
import com.thienpm.footballclub.auth.repository.EmailVerificationTokenRepository;
import com.thienpm.footballclub.common.email.EmailService;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.common.token.TokenService;
import com.thienpm.footballclub.config.properties.EmailVerificationProperties;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.enums.AccountStatus;
import com.thienpm.footballclub.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor

public class EmailVerificationService {

    private final UserRepository userRepository;
    private final EmailVerificationTokenRepository tokenRepository;
    private final EmailService emailService;
    private final EmailVerificationProperties properties;
    private final TokenService tokenService;

    @Transactional
    public boolean sendVerificationEmail(User user) {
        if (user == null || user.getId() == null) {
            throw new IllegalArgumentException(
                    "User must be persisted before sending verification email"
            );
        }

        // Lock user row để ngăn chặn các yêu cầu resend đồng thời
        User lockedUser = userRepository.findByIdForUpdate(user.getId())
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.RESOURCE_NOT_FOUND));

        if (lockedUser.isEmailVerified()) {
            return false;
        }

        LocalDateTime now = LocalDateTime.now();

        // Kiểm tra resend cooldown
        Optional<EmailVerificationToken> latestToken =
                tokenRepository.findFirstByUser_IdOrderByCreatedAtDesc(lockedUser.getId());

        if (latestToken.isPresent()) {
            LocalDateTime nextAllowedTime = latestToken.get()
                    .getCreatedAt()
                    .plusSeconds(properties.resendCooldownSeconds());

            if (now.isBefore(nextAllowedTime)) {
                return false;
            }
        }

        // Thu hồi các token chưa sử dụng trước đó
        tokenRepository.revokeAllUnusedTokensByUserId(lockedUser.getId(), now);

        String rawToken = tokenService.generateRawToken();
        String tokenHash = tokenService.hashToken(rawToken);

        EmailVerificationToken token = new EmailVerificationToken();
        token.setUser(lockedUser);
        token.setTokenHash(tokenHash);
        token.setExpiresAt(
                now.plusMinutes(properties.expirationMinutes())
        );

        tokenRepository.save(token);

        String verificationLink = properties.verificationUrl()
                + "?token=" + rawToken;

        // Send verification email
        String htmlContent = """
            <html>
                <body>
                    <h2>Chào mừng bạn đến với CLB Bóng Đá Phú Mỹ!</h2>
                    <p>Vui lòng xác minh địa chỉ email của bạn bằng cách nhấn vào nút bên dưới:</p>
                    <a href="%s">Xác minh email</a>
                    <p>Liên kết này sẽ hết hạn sau %d phút.</p>
                    <p>Nếu bạn không đăng ký tài khoản này, vui lòng bỏ qua email.</p>
                </body>
            </html>
            """.formatted(
                verificationLink,
                properties.expirationMinutes()
        );

        emailService.sendHtmlEmail(
                lockedUser.getEmail(),
                "CLB Bóng Đá Phú Mỹ - Xác minh địa chỉ email",
                htmlContent
        );

        log.info(
                "Verification email sent. userId={}",
                lockedUser.getId()
        );

        return true;
    }

    @Transactional
    public User verifyEmail(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new BusinessException(BusinessErrorCode.INVALID_EMAIL_VERIFICATION_TOKEN);
        }

        String tokenHash = tokenService.hashToken(rawToken);

        // Lấy userId
        EmailVerificationToken initialToken = tokenRepository
                .findByTokenHash(tokenHash)
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.INVALID_EMAIL_VERIFICATION_TOKEN));

        Long userId = initialToken.getUser().getId();

        // 2. Lock user
        User user = userRepository.findByIdForUpdate(userId)
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.INVALID_EMAIL_VERIFICATION_TOKEN));

        // 3. Lock token
        EmailVerificationToken token = tokenRepository
                .findByTokenHashForUpdate(tokenHash)
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.INVALID_EMAIL_VERIFICATION_TOKEN));

        LocalDateTime now = LocalDateTime.now();

        if (user.isEmailVerified()) {
            throw new BusinessException(
                    BusinessErrorCode.EMAIL_ALREADY_VERIFIED
            );
        }

        if (token.getUsedAt() != null
                || token.getRevokedAt() != null
                || !token.getUser().getId().equals(userId)) {
            throw new BusinessException(
                    BusinessErrorCode.INVALID_EMAIL_VERIFICATION_TOKEN
            );
        }

        if (!token.getExpiresAt().isAfter(now)) {
            throw new BusinessException(
                    BusinessErrorCode.EMAIL_VERIFICATION_TOKEN_EXPIRED
            );
        }

        if(user.getAccountStatus() != AccountStatus.ACTIVE) {
            throw new BusinessException(
                    BusinessErrorCode.ACCOUNT_DISABLED
            );
        }

        user.setEmailVerified(true);
        token.setUsedAt(now);

        log.info(
                "Email verified successfully. userId={}",
                user.getId()
        );

        return user;
    }
}
