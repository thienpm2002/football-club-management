package com.thienpm.footballclub.auth.service;

import com.thienpm.footballclub.auth.entity.UserSession;
import com.thienpm.footballclub.auth.enums.SessionRevokeReason;
import com.thienpm.footballclub.auth.repository.UserSessionRepository;
import com.thienpm.footballclub.config.properties.SessionProperties;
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
public class UserSessionService {

    private final UserSessionRepository userSessionRepository;
    private final RefreshTokenService refreshTokenService;
    private final SessionProperties sessionProperties;

    @Transactional
    public UserSession createSession(
            User user,
            String deviceName,
            String userAgent,
            String ipAddress
    ) {
        if (user == null || user.getId() == null) {
            throw new IllegalArgumentException(
                    "User must be persisted before creating a session"
            );
        }

        if (user.getAccountStatus() != AccountStatus.ACTIVE) {
            throw new IllegalStateException(
                    "Cannot create session for an inactive account"
            );
        }

        LocalDateTime now = LocalDateTime.now();

        UserSession session = new UserSession();
        session.setUser(user);
        session.setDeviceName(deviceName);
        session.setUserAgent(userAgent != null && userAgent.length() > 500
                ? userAgent.substring(0, 500)
                : userAgent);
        session.setIpAddress(ipAddress);
        session.setExpiresAt(
                now.plusDays(sessionProperties.expirationDays())
        );

        return userSessionRepository.save(session);
    }

    @Transactional
    public void revokeSession(
            Long sessionId,
            Long userId,
            SessionRevokeReason reason
    ) {
        if (sessionId == null || userId == null || reason == null) {
            throw new IllegalArgumentException(
                    "Session ID, user ID and revoke reason are required"
            );
        }

        UserSession session = userSessionRepository
                .findByIdAndUser_Id(sessionId, userId)
                .orElse(null);

        // Logout idempotent: session không tồn tại thì không cần làm gì.
        if (session == null) {
            return;
        }

        if (session.getRevokedAt() == null) {
            session.setRevokedAt(LocalDateTime.now());
            session.setRevokeReason(reason);
        }

        // Đảm bảo các refresh token còn hoạt động cũng bị thu hồi.
        refreshTokenService.revokeAllRefreshTokens(sessionId);
    }

    @Transactional
    public void revokeAllSessions(
            Long userId,
            SessionRevokeReason reason
    ) {
        if (userId == null || reason == null) {
            throw new IllegalArgumentException(
                    "User ID and revoke reason are required"
            );
        }

        LocalDateTime now = LocalDateTime.now();

        var sessions = userSessionRepository.findAllByUser_Id(userId);

        int revokedCount = 0;

        for (UserSession session : sessions) {
            if (session.getRevokedAt() == null) {
                session.setRevokedAt(now);
                session.setRevokeReason(reason);
                revokedCount++;
            }

            refreshTokenService.revokeAllRefreshTokens(session.getId());
        }

        if (revokedCount > 0) {
            log.info(
                    "User sessions revoked. userId={}, reason={}, revokedCount={}",
                    userId,
                    reason,
                    revokedCount
            );
        }
    }
}
