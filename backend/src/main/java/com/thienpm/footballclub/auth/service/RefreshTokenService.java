package com.thienpm.footballclub.auth.service;

import com.thienpm.footballclub.auth.dto.RefreshTokenRotationResult;
import com.thienpm.footballclub.auth.dto.RefreshTokenSessionInfo;
import com.thienpm.footballclub.auth.enums.SessionRevokeReason;
import com.thienpm.footballclub.auth.exception.RefreshTokenReuseException;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.common.token.TokenService;
import com.thienpm.footballclub.config.properties.RefreshTokenProperties;
import com.thienpm.footballclub.auth.entity.RefreshToken;
import com.thienpm.footballclub.auth.entity.UserSession;
import com.thienpm.footballclub.auth.repository.RefreshTokenRepository;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.enums.AccountStatus;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class RefreshTokenService {

    private final RefreshTokenRepository refreshTokenRepository;
    private final RefreshTokenProperties refreshTokenProperties;
    private final TokenService tokenService;

    private record CreatedRefreshToken(
            String rawToken,
            RefreshToken entity
    ) {
    }

    @Transactional
    public String createRefreshToken(UserSession session) {
        LocalDateTime now = LocalDateTime.now();

        CreatedRefreshToken created = createRefreshTokenRecord(session, now);

        return created.rawToken();
    }

    @Transactional(noRollbackFor = RefreshTokenReuseException.class)
    public RefreshTokenRotationResult validateAndRotate(String rawToken) {
        LocalDateTime now = LocalDateTime.now();

        if(rawToken == null || rawToken.isBlank()) {
            throw new BusinessException(BusinessErrorCode.INVALID_REFRESH_TOKEN);
        }

        String tokenHash = tokenService.hashToken(rawToken);

        // Lock token
        RefreshToken oldToken = refreshTokenRepository
                .findByTokenHashForUpdate(tokenHash)
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.INVALID_REFRESH_TOKEN));

        UserSession session = oldToken.getSession();

        // Thu hồi session khi phát hiện dùng token đã qua sử dụng
        if (oldToken.getUsedAt() != null) {
            session.setRevokedAt(now);
            session.setRevokeReason(SessionRevokeReason.SECURITY_EVENT);

            log.warn(
                    "Refresh token reuse detected. userId={}, sessionId={}",
                    session.getUser().getId(),
                    session.getId()
            );

            throw new RefreshTokenReuseException();
        }

        if (oldToken.getRevokedAt() != null
                || !oldToken.getExpiresAt().isAfter(now)) {
            throw new BusinessException(BusinessErrorCode.INVALID_REFRESH_TOKEN);
        }

        if (session.getRevokedAt() != null
                || !session.getExpiresAt().isAfter(now)) {
            throw new BusinessException(BusinessErrorCode.INVALID_REFRESH_TOKEN);
        }

        User user = session.getUser();
        if (user.getAccountStatus() != AccountStatus.ACTIVE
                || !user.isEmailVerified()) {
            throw new BusinessException(BusinessErrorCode.INVALID_REFRESH_TOKEN);
        }

        CreatedRefreshToken created =
                createRefreshTokenRecord(session, now);

        RefreshToken newToken = created.entity();

        // Đánh dấu token cũ là đã sử dụng và liên kết nó với token mới.
        oldToken.setUsedAt(now);
        oldToken.setReplacedBy(newToken);

        refreshTokenRepository.save(oldToken);

        // Cập nhật session activity.
        session.setLastUsedAt(now);

        return new RefreshTokenRotationResult(
                created.rawToken(),
                user.getId(),
                session.getId(),
                user.getRole().getName()
        );

    }

    @Transactional
    public RefreshTokenSessionInfo findSessionInfoForUpdate(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            return null;
        }

        String tokenHash = tokenService.hashToken(rawToken);

        return refreshTokenRepository
                .findByTokenHashForUpdate(tokenHash)
                .map(refreshToken -> {
                    UserSession session = refreshToken.getSession();

                    return new RefreshTokenSessionInfo(
                            session.getId(),
                            session.getUser().getId()
                    );
                })
                .orElse(null);
    }

    @Transactional
    public void revokeAllRefreshTokens(Long sessionId) {
        if (sessionId == null) {
            throw new IllegalArgumentException("Session ID is required");
        }

        refreshTokenRepository.revokeAllActiveTokens(
                sessionId,
                LocalDateTime.now()
        );
    }

    private CreatedRefreshToken createRefreshTokenRecord(
            UserSession session,
            LocalDateTime now
    ) {
        if (session.getId() == null) {
            throw new IllegalStateException(
                    "User session must be persisted before creating refresh token"
            );
        }

        if (session.getRevokedAt() != null
                || !session.getExpiresAt().isAfter(now)) {
            throw new IllegalStateException(
                    "Cannot create refresh token for an inactive session"
            );
        }

        String rawToken = tokenService.generateRawToken();
        String tokenHash = tokenService.hashToken(rawToken);

        LocalDateTime tokenExpiration = now.plusDays(
                refreshTokenProperties.expirationDays()
        );

        LocalDateTime expiresAt = tokenExpiration.isBefore(session.getExpiresAt())
                ? tokenExpiration
                : session.getExpiresAt();

        RefreshToken refreshToken = new RefreshToken();
        refreshToken.setSession(session);
        refreshToken.setTokenHash(tokenHash);
        refreshToken.setExpiresAt(expiresAt);

        refreshTokenRepository.save(refreshToken);

        return new CreatedRefreshToken(rawToken, refreshToken);
    }
}
