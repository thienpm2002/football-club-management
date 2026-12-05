package com.thienpm.footballclub.auth.service;

import com.thienpm.footballclub.auth.entity.PasswordResetToken;
import com.thienpm.footballclub.auth.repository.PasswordResetTokenRepository;
import com.thienpm.footballclub.common.email.EmailService;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.token.TokenService;
import com.thienpm.footballclub.config.properties.PasswordResetProperties;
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
public class PasswordResetService {

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final EmailService emailService;
    private final PasswordResetProperties properties;
    private final TokenService tokenService;

    @Transactional
    public boolean sendPasswordResetEmail(User user) {
        if (user == null || user.getId() == null) {
            throw new IllegalArgumentException(
                    "User must be persisted before sending password reset email"
            );
        }

        // Lock user row để ngăn chặn các yêu cầu forgot password đồng thời.
        User lockedUser = userRepository.findByIdForUpdate(user.getId())
                .orElseThrow(() ->
                        new BusinessException(BusinessErrorCode.RESOURCE_NOT_FOUND)
                );

        if (!lockedUser.isEmailVerified()
                || lockedUser.getAccountStatus() != AccountStatus.ACTIVE) {
            return false;
        }

        LocalDateTime now = LocalDateTime.now();

        // Kiểm tra resend cooldown.
        Optional<PasswordResetToken> latestToken =
                tokenRepository.findTopByUser_IdOrderByCreatedAtDesc(lockedUser.getId());

        if (latestToken.isPresent()) {
            LocalDateTime nextAllowedTime = latestToken.get()
                    .getCreatedAt()
                    .plusSeconds(properties.resendCooldownSeconds());

            if (now.isBefore(nextAllowedTime)) {
                return false;
            }
        }

        tokenRepository.revokeAllUnusedTokensByUserId(lockedUser.getId(), now);

        String rawToken = tokenService.generateRawToken();
        String tokenHash = tokenService.hashToken(rawToken);

        PasswordResetToken token = new PasswordResetToken();
        token.setUser(lockedUser);
        token.setTokenHash(tokenHash);
        token.setExpiresAt(
                now.plusMinutes(properties.expirationMinutes())
        );

        tokenRepository.save(token);

        String resetLink = properties.resetUrl()
                + "?token=" + rawToken;

        // Send password reset email.
        String htmlContent = """
                <html>
                    <body>
                        <h2>CLB Bóng Đá Phú Mỹ - Đặt lại mật khẩu</h2>
                        <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn.</p>
                        <p>Vui lòng nhấn vào nút bên dưới để tạo mật khẩu mới:</p>
                        <a href="%s">Đặt lại mật khẩu</a>
                        <p>Liên kết này sẽ hết hạn sau %d phút.</p>
                        <p>Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.</p>
                    </body>
                </html>
                """.formatted(
                resetLink,
                properties.expirationMinutes()
        );

        emailService.sendHtmlEmail(
                lockedUser.getEmail(),
                "CLB Bóng Đá Phú Mỹ - Đặt lại mật khẩu",
                htmlContent
        );

        log.info(
                "Password reset email sent. userId={}",
                lockedUser.getId()
        );

        return true;
    }

    @Transactional
    public User validateAndConsumeToken(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new BusinessException(
                    BusinessErrorCode.INVALID_PASSWORD_RESET_TOKEN
            );
        }

        String tokenHash = tokenService.hashToken(rawToken);

        // Lấy userId
        PasswordResetToken initialToken = tokenRepository
                .findByTokenHash(tokenHash)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.INVALID_PASSWORD_RESET_TOKEN
                ));

        Long userId = initialToken.getUser().getId();

        // 2. Lock user
        User user = userRepository.findByIdForUpdate(userId)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.INVALID_PASSWORD_RESET_TOKEN
                ));

        // 3. Lock token
        PasswordResetToken token = tokenRepository
                .findByTokenHashForUpdate(tokenHash)
                .orElseThrow(() -> new BusinessException(
                        BusinessErrorCode.INVALID_PASSWORD_RESET_TOKEN
                ));

        LocalDateTime now = LocalDateTime.now();

        if (token.getUsedAt() != null
                || token.getRevokedAt() != null
                || !token.getUser().getId().equals(userId)) {
            throw new BusinessException(
                    BusinessErrorCode.INVALID_PASSWORD_RESET_TOKEN
            );
        }

        if(!token.getExpiresAt().isAfter(now)) {
            throw new BusinessException(
                    BusinessErrorCode.PASSWORD_RESET_TOKEN_EXPIRED
            );
        }

        if (!user.isEmailVerified()
                || user.getAccountStatus() != AccountStatus.ACTIVE) {
            throw new BusinessException(
                    BusinessErrorCode.INVALID_PASSWORD_RESET_TOKEN
            );
        }

        token.setUsedAt(now);

        return user;
    }

}

