
package com.thienpm.footballclub.integration.auth.service;

import com.thienpm.footballclub.auth.entity.UserSession;
import com.thienpm.footballclub.auth.enums.SessionRevokeReason;
import com.thienpm.footballclub.auth.repository.UserSessionRepository;
import com.thienpm.footballclub.auth.service.RefreshTokenService;
import com.thienpm.footballclub.auth.service.UserSessionService;
import com.thienpm.footballclub.user.entity.Role;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.enums.AccountStatus;
import com.thienpm.footballclub.user.repository.RoleRepository;
import com.thienpm.footballclub.user.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class UserSessionServiceIntegrationTest {

    @Autowired
    private UserSessionService userSessionService;

    @Autowired
    private RefreshTokenService refreshTokenService;

    @Autowired
    private UserSessionRepository userSessionRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private EntityManager entityManager;

    @Test
    void shouldCreateSessionAndPersistMetadataSuccessfully() {
        User user = createPersistedUser(
                "session-create@test.com"
        );

        UserSession session = userSessionService.createSession(
                user,
                "Chrome on Windows",
                "Mozilla/5.0 Integration Test",
                "127.0.0.1"
        );

        assertNotNull(session.getId());

        entityManager.flush();
        entityManager.clear();

        UserSession persistedSession = userSessionRepository
                .findById(session.getId())
                .orElseThrow();

        assertEquals(user.getId(), persistedSession.getUser().getId());
        assertEquals("Chrome on Windows", persistedSession.getDeviceName());
        assertEquals(
                "Mozilla/5.0 Integration Test",
                persistedSession.getUserAgent()
        );
        assertEquals("127.0.0.1", persistedSession.getIpAddress());
        assertNotNull(persistedSession.getCreatedAt());
        assertTrue(
                persistedSession.getExpiresAt()
                        .isAfter(persistedSession.getCreatedAt())
        );
        assertNull(persistedSession.getRevokedAt());
        assertNull(persistedSession.getRevokeReason());
    }

    @Test
    void shouldRejectSessionCreationForUnpersistedUser() {
        User user = new User();
        user.setEmail("session-unpersisted@test.com");

        assertThrows(
                IllegalArgumentException.class,
                () -> userSessionService.createSession(
                        user,
                        "Test device",
                        "Test user agent",
                        "127.0.0.1"
                )
        );
    }

    @Test
    void shouldRejectSessionCreationForInactiveAccount() {
        User user = createPersistedUser(
                "session-inactive@test.com"
        );

        AccountStatus inactiveStatus = findInactiveAccountStatus();

        user.setAccountStatus(inactiveStatus);
        userRepository.saveAndFlush(user);

        assertThrows(
                IllegalStateException.class,
                () -> userSessionService.createSession(
                        user,
                        "Test device",
                        "Test user agent",
                        "127.0.0.1"
                )
        );

        assertEquals(
                0,
                userSessionRepository.findAllByUser_Id(user.getId()).size()
        );
    }

    @Test
    void shouldRevokeSessionAndItsActiveRefreshTokens() {
        User user = createPersistedUser(
                "session-revoke@test.com"
        );

        UserSession session = createPersistedSession(user);

        refreshTokenService.createRefreshToken(session);

        userSessionService.revokeSession(
                session.getId(),
                user.getId(),
                SessionRevokeReason.LOGOUT
        );

        entityManager.flush();
        entityManager.clear();

        UserSession persistedSession = userSessionRepository
                .findById(session.getId())
                .orElseThrow();

        assertNotNull(persistedSession.getRevokedAt());
        assertEquals(
                SessionRevokeReason.LOGOUT,
                persistedSession.getRevokeReason()
        );

        assertEquals(
                0,
                countActiveRefreshTokens(session.getId())
        );
    }

    @Test
    void shouldNotRevokeSessionOwnedByAnotherUser() {
        User owner = createPersistedUser(
                "session-owner@test.com"
        );

        User anotherUser = createPersistedUser(
                "session-another-user@test.com"
        );

        UserSession session = createPersistedSession(owner);

        refreshTokenService.createRefreshToken(session);

        userSessionService.revokeSession(
                session.getId(),
                anotherUser.getId(),
                SessionRevokeReason.LOGOUT
        );

        entityManager.flush();
        entityManager.clear();

        UserSession persistedSession = userSessionRepository
                .findById(session.getId())
                .orElseThrow();

        assertNull(persistedSession.getRevokedAt());
        assertNull(persistedSession.getRevokeReason());

        assertEquals(
                1,
                countActiveRefreshTokens(session.getId())
        );
    }

    @Test
    void shouldHandleRevokingNonExistingSessionIdempotently() {
        User user = createPersistedUser(
                "session-non-existing@test.com"
        );

        assertDoesNotThrow(
                () -> userSessionService.revokeSession(
                        Long.MAX_VALUE,
                        user.getId(),
                        SessionRevokeReason.LOGOUT
                )
        );
    }

    @Test
    void shouldPreserveOriginalRevokeReasonWhenRevokingAgain() {
        User user = createPersistedUser(
                "session-revoke-twice@test.com"
        );

        UserSession session = createPersistedSession(user);

        refreshTokenService.createRefreshToken(session);

        userSessionService.revokeSession(
                session.getId(),
                user.getId(),
                SessionRevokeReason.LOGOUT
        );

        entityManager.flush();
        entityManager.clear();

        UserSession firstRevokedSession = userSessionRepository
                .findById(session.getId())
                .orElseThrow();

        LocalDateTime originalRevokedAt =
                firstRevokedSession.getRevokedAt();

        userSessionService.revokeSession(
                session.getId(),
                user.getId(),
                SessionRevokeReason.PASSWORD_CHANGED
        );

        entityManager.flush();
        entityManager.clear();

        UserSession persistedSession = userSessionRepository
                .findById(session.getId())
                .orElseThrow();

        assertEquals(
                originalRevokedAt,
                persistedSession.getRevokedAt()
        );

        assertEquals(
                SessionRevokeReason.LOGOUT,
                persistedSession.getRevokeReason()
        );

        assertEquals(
                0,
                countActiveRefreshTokens(session.getId())
        );
    }

    @Test
    void shouldRevokeAllSessionsAndRefreshTokensOfUser() {
        User user = createPersistedUser(
                "session-revoke-all@test.com"
        );

        User anotherUser = createPersistedUser(
                "session-revoke-all-other@test.com"
        );

        UserSession firstSession = createPersistedSession(user);
        UserSession secondSession = createPersistedSession(user);
        UserSession anotherUserSession =
                createPersistedSession(anotherUser);

        refreshTokenService.createRefreshToken(firstSession);
        refreshTokenService.createRefreshToken(secondSession);
        refreshTokenService.createRefreshToken(anotherUserSession);

        userSessionService.revokeAllSessions(
                user.getId(),
                SessionRevokeReason.LOGOUT_ALL
        );

        entityManager.flush();
        entityManager.clear();

        UserSession persistedFirstSession = userSessionRepository
                .findById(firstSession.getId())
                .orElseThrow();

        UserSession persistedSecondSession = userSessionRepository
                .findById(secondSession.getId())
                .orElseThrow();

        UserSession persistedAnotherUserSession =
                userSessionRepository
                        .findById(anotherUserSession.getId())
                        .orElseThrow();

        assertNotNull(persistedFirstSession.getRevokedAt());
        assertNotNull(persistedSecondSession.getRevokedAt());

        assertEquals(
                SessionRevokeReason.LOGOUT_ALL,
                persistedFirstSession.getRevokeReason()
        );

        assertEquals(
                SessionRevokeReason.LOGOUT_ALL,
                persistedSecondSession.getRevokeReason()
        );

        assertNull(persistedAnotherUserSession.getRevokedAt());

        assertEquals(
                0,
                countActiveRefreshTokens(firstSession.getId())
        );

        assertEquals(
                0,
                countActiveRefreshTokens(secondSession.getId())
        );

        assertEquals(
                1,
                countActiveRefreshTokens(anotherUserSession.getId())
        );
    }

    private User createPersistedUser(String email) {
        Role userRole = roleRepository
                .findByName("USER")
                .orElseThrow();

        User user = new User();
        user.setEmail(email);
        user.setDisplayName("Integration Test User");
        user.setPasswordHash(
                passwordEncoder.encode("StrongPassword123!")
        );
        user.setRole(userRole);
        user.setEmailVerified(true);
        user.setAccountStatus(AccountStatus.ACTIVE);

        return userRepository.saveAndFlush(user);
    }

    private UserSession createPersistedSession(User user) {
        UserSession session = userSessionService.createSession(
                user,
                "Integration Test Device",
                "Integration Test User Agent",
                "127.0.0.1"
        );

        return userSessionRepository.saveAndFlush(session);
    }

    private long countActiveRefreshTokens(Long sessionId) {
        return ((Number) entityManager.createNativeQuery("""
                SELECT COUNT(*)
                FROM refresh_tokens
                WHERE session_id = :sessionId
                  AND used_at IS NULL
                  AND revoked_at IS NULL
                """)
                .setParameter("sessionId", sessionId)
                .getSingleResult())
                .longValue();
    }

    private AccountStatus findInactiveAccountStatus() {
        return java.util.Arrays.stream(AccountStatus.values())
                .filter(status -> status != AccountStatus.ACTIVE)
                .findFirst()
                .orElseThrow(() ->
                        new IllegalStateException(
                                "AccountStatus must contain an inactive status"
                        )
                );
    }
}
