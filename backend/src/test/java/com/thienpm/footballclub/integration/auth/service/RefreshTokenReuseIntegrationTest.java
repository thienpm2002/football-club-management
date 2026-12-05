package com.thienpm.footballclub.integration.auth.service;

import com.thienpm.footballclub.auth.entity.UserSession;
import com.thienpm.footballclub.auth.enums.SessionRevokeReason;
import com.thienpm.footballclub.auth.exception.RefreshTokenReuseException;
import com.thienpm.footballclub.auth.repository.RefreshTokenRepository;
import com.thienpm.footballclub.auth.repository.UserSessionRepository;
import com.thienpm.footballclub.auth.service.RefreshTokenService;
import com.thienpm.footballclub.common.token.TokenService;
import com.thienpm.footballclub.user.entity.Role;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.enums.AccountStatus;
import com.thienpm.footballclub.user.repository.RoleRepository;
import com.thienpm.footballclub.user.repository.UserRepository;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.time.LocalDateTime;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
class RefreshTokenReuseIntegrationTest {

    @Autowired
    private RefreshTokenService refreshTokenService;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private UserSessionRepository userSessionRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private TokenService tokenService;

    /**
     * Trường hợp:
     * Refresh token đã được sử dụng để rotate sang token mới.
     * Client tiếp tục gửi lại refresh token cũ.
     *
     * Kết quả mong đợi:
     * - Service phát hiện refresh token reuse.
     * - Service ném RefreshTokenReuseException.
     * - Session bị thu hồi với lý do SECURITY_EVENT.
     * - Thay đổi thu hồi session được commit xuống database
     *   dù service ném exception.
     */
    @Test
    void shouldRevokeSessionAndCommitWhenRefreshTokenIsReused() {
        // Arrange
        Role role = roleRepository.findByName("USER")
                .orElseThrow();

        User user = new User();
        user.setRole(role);
        user.setEmail("reuse-" + UUID.randomUUID() + "@test.com");
        user.setDisplayName("Reuse Test User");
        user.setEmailVerified(true);
        user.setAccountStatus(AccountStatus.ACTIVE);

        userRepository.saveAndFlush(user);

        UserSession session = new UserSession();
        session.setUser(user);
        session.setExpiresAt(LocalDateTime.now().plusDays(30));

        userSessionRepository.saveAndFlush(session);

        Long sessionId = session.getId();

        String oldRawToken =
                refreshTokenService.createRefreshToken(session);

        // Token cũ được sử dụng hợp lệ để rotate.
        refreshTokenService.validateAndRotate(oldRawToken);

        // Act & Assert
        assertThrows(
                RefreshTokenReuseException.class,
                () -> refreshTokenService.validateAndRotate(oldRawToken)
        );

        // Verify
        UserSession revokedSession = userSessionRepository
                .findById(sessionId)
                .orElseThrow();

        assertNotNull(revokedSession.getRevokedAt());

        assertEquals(
                SessionRevokeReason.SECURITY_EVENT,
                revokedSession.getRevokeReason()
        );
    }
}
