package com.thienpm.footballclub.integration.auth.service;

import com.thienpm.footballclub.auth.entity.PasswordResetToken;
import com.thienpm.footballclub.auth.repository.PasswordResetTokenRepository;
import com.thienpm.footballclub.auth.service.PasswordResetService;
import com.thienpm.footballclub.common.email.EmailService;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.common.token.TokenService;
import com.thienpm.footballclub.user.entity.Role;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.enums.AccountStatus;
import com.thienpm.footballclub.user.repository.RoleRepository;
import com.thienpm.footballclub.user.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class PasswordResetServiceIntegrationTest {

    @Autowired
    private PasswordResetService passwordResetService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private PasswordResetTokenRepository tokenRepository;

    @Autowired
    private TokenService tokenService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private EntityManager entityManager;

    @MockitoBean
    private EmailService emailService;

    @BeforeEach
    void setUp() {
        reset(emailService);
    }

    @Test
    void shouldSendPasswordResetEmailAndPersistTokenSuccessfully() {
        User user = createPersistedUser(
                "password-reset-success@test.com",
                true
        );

        boolean result = passwordResetService
                .sendPasswordResetEmail(user);

        assertTrue(result);

        verify(emailService).sendHtmlEmail(
                eq(user.getEmail()),
                eq("CLB Bóng Đá Phú Mỹ - Đặt lại mật khẩu"),
                anyString()
        );

        entityManager.flush();
        entityManager.clear();

        PasswordResetToken persistedToken = tokenRepository
                .findTopByUser_IdOrderByCreatedAtDesc(user.getId())
                .orElseThrow();

        assertNotNull(persistedToken.getId());
        assertNotNull(persistedToken.getTokenHash());
        assertEquals(64, persistedToken.getTokenHash().length());
        assertTrue(persistedToken.getExpiresAt().isAfter(
                persistedToken.getCreatedAt()
        ));
        assertNull(persistedToken.getUsedAt());
        assertNull(persistedToken.getRevokedAt());
    }

    @Test
    void shouldNotSendPasswordResetEmailWhenEmailIsNotVerified() {
        User user = createPersistedUser(
                "password-reset-unverified@test.com",
                false
        );

        boolean result = passwordResetService
                .sendPasswordResetEmail(user);

        assertFalse(result);

        verifyNoInteractions(emailService);

        assertEquals(
                0,
                countTokensByUserId(user.getId())
        );
    }

    @Test
    void shouldRejectPasswordResetEmailWhenUserIsNotPersisted() {
        User user = new User();
        user.setEmail("not-persisted@test.com");

        assertThrows(
                IllegalArgumentException.class,
                () -> passwordResetService
                        .sendPasswordResetEmail(user)
        );

        verifyNoInteractions(emailService);
    }

    @Test
    void shouldApplyResendCooldown() {
        User user = createPersistedUser(
                "password-reset-cooldown@test.com",
                true
        );

        boolean firstResult = passwordResetService
                .sendPasswordResetEmail(user);

        assertTrue(firstResult);

        // Ensure created_at is persisted and reload the entity.
        entityManager.flush();
        entityManager.clear();

        User persistedUser = userRepository
                .findById(user.getId())
                .orElseThrow();

        boolean secondResult = passwordResetService
                .sendPasswordResetEmail(persistedUser);

        assertFalse(secondResult);

        verify(emailService, times(1)).sendHtmlEmail(
                eq(persistedUser.getEmail()),
                eq("CLB Bóng Đá Phú Mỹ - Đặt lại mật khẩu"),
                anyString()
        );

        assertEquals(
                1,
                countTokensByUserId(persistedUser.getId())
        );
    }

    @Test
    void shouldRevokePreviousUnusedTokenWhenSendingNewToken() {
        User user = createPersistedUser(
                "password-reset-revoke-old@test.com",
                true
        );

        PasswordResetToken oldToken = createPersistedToken(
                user,
                "old-password-reset-token",
                LocalDateTime.now().plusHours(1)
        );

        // Move created_at outside the resend cooldown.
        entityManager.createNativeQuery("""
                UPDATE password_reset_tokens
                SET created_at = :createdAt
                WHERE id = :tokenId
                """)
                .setParameter(
                        "createdAt",
                        LocalDateTime.now().minusHours(1)
                )
                .setParameter("tokenId", oldToken.getId())
                .executeUpdate();

        entityManager.clear();

        boolean result = passwordResetService
                .sendPasswordResetEmail(user);

        assertTrue(result);

        entityManager.flush();
        entityManager.clear();

        PasswordResetToken persistedOldToken = tokenRepository
                .findById(oldToken.getId())
                .orElseThrow();

        assertNotNull(persistedOldToken.getRevokedAt());

        assertEquals(
                2,
                countTokensByUserId(user.getId())
        );

        verify(emailService, times(1)).sendHtmlEmail(
                eq(user.getEmail()),
                eq("CLB Bóng Đá Phú Mỹ - Đặt lại mật khẩu"),
                anyString()
        );
    }

    @Test
    void shouldValidateAndConsumePasswordResetTokenSuccessfully() {
        User user = createPersistedUser(
                "password-reset-validate@test.com",
                true
        );

        String rawToken = "valid-password-reset-token";

        PasswordResetToken token = createPersistedToken(
                user,
                rawToken,
                LocalDateTime.now().plusMinutes(15)
        );

        User result = passwordResetService
                .validateAndConsumeToken(rawToken);

        assertEquals(user.getId(), result.getId());

        entityManager.flush();
        entityManager.clear();

        PasswordResetToken persistedToken = tokenRepository
                .findById(token.getId())
                .orElseThrow();

        assertNotNull(persistedToken.getUsedAt());
        assertNull(persistedToken.getRevokedAt());
    }

    @Test
    void shouldRejectExpiredTokenWithoutChangingDatabaseState() {
        User user = createPersistedUser(
                "password-reset-expired@test.com",
                true
        );

        String rawToken = "expired-password-reset-token";

        PasswordResetToken token = createPersistedToken(
                user,
                rawToken,
                LocalDateTime.now().plusMinutes(15)
        );

        // Keep expires_at > created_at while making the token expired.
        entityManager.createNativeQuery("""
                UPDATE password_reset_tokens
                SET created_at = :createdAt,
                    expires_at = :expiredAt
                WHERE id = :tokenId
                """)
                .setParameter(
                        "createdAt",
                        LocalDateTime.now().minusMinutes(30)
                )
                .setParameter(
                        "expiredAt",
                        LocalDateTime.now().minusMinutes(15)
                )
                .setParameter("tokenId", token.getId())
                .executeUpdate();

        entityManager.clear();

        assertThrows(
                BusinessException.class,
                () -> passwordResetService
                        .validateAndConsumeToken(rawToken)
        );

        entityManager.flush();
        entityManager.clear();

        PasswordResetToken persistedToken = tokenRepository
                .findById(token.getId())
                .orElseThrow();

        assertNull(persistedToken.getUsedAt());
        assertNull(persistedToken.getRevokedAt());
    }

    @Test
    void shouldRejectAlreadyUsedToken() {
        User user = createPersistedUser(
                "password-reset-used@test.com",
                true
        );

        String rawToken = "already-used-password-reset-token";

        PasswordResetToken token = createPersistedToken(
                user,
                rawToken,
                LocalDateTime.now().plusMinutes(15)
        );

        token.setUsedAt(LocalDateTime.now());
        tokenRepository.saveAndFlush(token);

        assertThrows(
                BusinessException.class,
                () -> passwordResetService
                        .validateAndConsumeToken(rawToken)
        );
    }

    @Test
    void shouldRejectRevokedToken() {
        User user = createPersistedUser(
                "password-reset-revoked@test.com",
                true
        );

        String rawToken = "revoked-password-reset-token";

        PasswordResetToken token = createPersistedToken(
                user,
                rawToken,
                LocalDateTime.now().plusMinutes(15)
        );

        token.setRevokedAt(LocalDateTime.now());
        tokenRepository.saveAndFlush(token);

        assertThrows(
                BusinessException.class,
                () -> passwordResetService
                        .validateAndConsumeToken(rawToken)
        );
    }

    @Test
    void shouldRejectBlankToken() {
        assertThrows(
                BusinessException.class,
                () -> passwordResetService
                        .validateAndConsumeToken(" ")
        );
    }

    @Test
    void shouldRejectUnknownToken() {
        assertThrows(
                BusinessException.class,
                () -> passwordResetService
                        .validateAndConsumeToken(
                                "unknown-password-reset-token"
                        )
        );
    }

    private User createPersistedUser(
            String email,
            boolean emailVerified
    ) {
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
        user.setEmailVerified(emailVerified);
        user.setAccountStatus(AccountStatus.ACTIVE);

        return userRepository.saveAndFlush(user);
    }

    private PasswordResetToken createPersistedToken(
            User user,
            String rawToken,
            LocalDateTime expiresAt
    ) {
        PasswordResetToken token = new PasswordResetToken();
        token.setUser(user);
        token.setTokenHash(tokenService.hashToken(rawToken));
        token.setExpiresAt(expiresAt);

        return tokenRepository.saveAndFlush(token);
    }

    private long countTokensByUserId(Long userId) {
        return tokenRepository.findAll()
                .stream()
                .filter(token ->
                        token.getUser().getId().equals(userId)
                )
                .count();
    }
}

