package com.thienpm.footballclub.integration.auth.service;

import com.thienpm.footballclub.auth.entity.EmailVerificationToken;
import com.thienpm.footballclub.auth.repository.EmailVerificationTokenRepository;
import com.thienpm.footballclub.auth.service.EmailVerificationService;
import com.thienpm.footballclub.common.email.EmailService;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.common.token.TokenService;
import com.thienpm.footballclub.config.properties.EmailVerificationProperties;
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
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class EmailVerificationServiceIntegrationTest {

    @Autowired
    private EmailVerificationService emailVerificationService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private EmailVerificationTokenRepository tokenRepository;

    @Autowired
    private TokenService tokenService;

    @Autowired
    private EmailVerificationProperties properties;

    @Autowired
    private EntityManager entityManager;

    @MockitoBean
    private EmailService emailService;

    // ==================== sendVerificationEmail() ====================

    /**
     * Trường hợp:
     * User tồn tại, email chưa xác minh và chưa có token.
     *
     * Kết quả mong đợi:
     * - Token mới được lưu vào database.
     * - Token có thời hạn hợp lệ.
     * - Email xác minh được gửi.
     */
    @Test
    void shouldSendVerificationEmailAndPersistTokenSuccessfully() {
        User user = createPersistedUser(
                "verification-send@test.com",
                false
        );

        boolean result = emailVerificationService
                .sendVerificationEmail(user);

        assertTrue(result);

        // Đảm bảo dữ liệu được ghi xuống database trước khi đọc lại.
        entityManager.flush();
        entityManager.clear();

        User persistedUser = userRepository
                .findById(user.getId())
                .orElseThrow();

        EmailVerificationToken token = tokenRepository
                .findFirstByUser_IdOrderByCreatedAtDesc(
                        persistedUser.getId()
                )
                .orElseThrow();

        assertEquals(
                persistedUser.getId(),
                token.getUser().getId()
        );

        assertNotNull(token.getTokenHash());
        assertNotNull(token.getExpiresAt());
        assertNull(token.getUsedAt());
        assertNull(token.getRevokedAt());

        assertTrue(
                token.getExpiresAt().isAfter(LocalDateTime.now())
        );

        assertFalse(persistedUser.isEmailVerified());

        verify(emailService).sendHtmlEmail(
                eq("verification-send@test.com"),
                eq("CLB Bóng Đá Phú Mỹ - Xác minh địa chỉ email"),
                argThat(content ->
                        content.contains(properties.verificationUrl())
                                && content.contains("?token=")
                                && content.contains("Xác minh email")
                )
        );
    }

    /**
     * Trường hợp:
     * Email của user đã được xác minh.
     *
     * Kết quả mong đợi:
     * - Không gửi email.
     * - Không tạo token mới.
     */
    @Test
    void shouldNotSendVerificationEmailWhenEmailIsAlreadyVerified() {
        User user = createPersistedUser(
                "verification-already@test.com",
                true
        );

        boolean result = emailVerificationService
                .sendVerificationEmail(user);

        assertFalse(result);

        assertTrue(
                tokenRepository
                        .findFirstByUser_IdOrderByCreatedAtDesc(
                                user.getId()
                        )
                        .isEmpty()
        );

        verifyNoInteractions(emailService);
    }

    // ==================== verifyEmail() ====================

    /**
     * Trường hợp:
     * Token hợp lệ, chưa sử dụng, chưa bị thu hồi
     * và chưa hết hạn.
     *
     * Kết quả mong đợi:
     * - Email user được xác minh trong database.
     * - Token được đánh dấu đã sử dụng.
     */
    @Test
    void shouldVerifyEmailAndPersistChangesSuccessfully() {
        User user = createPersistedUser(
                "verification-success@test.com",
                false
        );

        String rawToken = "integration-valid-verification-token";

        EmailVerificationToken token = createPersistedToken(
                user,
                rawToken,
                LocalDateTime.now().plusMinutes(15)
        );

        User result = emailVerificationService
                .verifyEmail(rawToken);

        assertEquals(user.getId(), result.getId());

        entityManager.flush();
        entityManager.clear();

        User persistedUser = userRepository
                .findById(user.getId())
                .orElseThrow();

        EmailVerificationToken persistedToken = tokenRepository
                .findById(token.getId())
                .orElseThrow();

        assertTrue(persistedUser.isEmailVerified());

        assertNotNull(persistedToken.getUsedAt());
        assertNull(persistedToken.getRevokedAt());
    }

    /**
     * Trường hợp:
     * Token đã hết hạn.
     *
     * Kết quả mong đợi:
     * - Ném BusinessException.
     * - Email user không được xác minh.
     * - Token không được đánh dấu đã sử dụng.
     */

    @Test
    void shouldRejectExpiredTokenWithoutChangingDatabaseState() {
        User user = createPersistedUser(
                "verification-expired@test.com",
                false
        );

        String rawToken = "integration-expired-verification-token";

        // Tạo token với thời hạn hợp lệ để INSERT qua CHECK constraint.
        EmailVerificationToken token = createPersistedToken(
                user,
                rawToken,
                LocalDateTime.now().plusMinutes(15)
        );

        // Chuyển token sang trạng thái hết hạn sau khi đã lưu.
        entityManager.createNativeQuery("""
        UPDATE email_verification_tokens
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
                () -> emailVerificationService.verifyEmail(rawToken)
        );

        entityManager.flush();
        entityManager.clear();

        User persistedUser = userRepository
                .findById(user.getId())
                .orElseThrow();

        EmailVerificationToken persistedToken = tokenRepository
                .findById(token.getId())
                .orElseThrow();

        assertFalse(persistedUser.isEmailVerified());
        assertNull(persistedToken.getUsedAt());
        assertNull(persistedToken.getRevokedAt());
    }

    /**
     * Trường hợp:
     * Token đã bị thu hồi.
     *
     * Kết quả mong đợi:
     * - Ném BusinessException.
     * - Email user không được xác minh.
     */
    @Test
    void shouldRejectRevokedToken() {
        User user = createPersistedUser(
                "verification-revoked@test.com",
                false
        );

        String rawToken = "integration-revoked-verification-token";

        EmailVerificationToken token = createPersistedToken(
                user,
                rawToken,
                LocalDateTime.now().plusMinutes(15)
        );

        token.setRevokedAt(LocalDateTime.now());
        tokenRepository.saveAndFlush(token);

        assertThrows(
                BusinessException.class,
                () -> emailVerificationService.verifyEmail(rawToken)
        );

        entityManager.flush();
        entityManager.clear();

        User persistedUser = userRepository
                .findById(user.getId())
                .orElseThrow();

        assertFalse(persistedUser.isEmailVerified());
    }

    // ==================== Test Helpers ====================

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
        user.setPasswordHash("encoded-password");
        user.setEmailVerified(emailVerified);
        user.setAccountStatus(AccountStatus.ACTIVE);
        user.setRole(userRole);

        return userRepository.saveAndFlush(user);
    }

    private EmailVerificationToken createPersistedToken(
            User user,
            String rawToken,
            LocalDateTime expiresAt
    ) {
        EmailVerificationToken token =
                new EmailVerificationToken();

        token.setUser(user);
        token.setTokenHash(tokenService.hashToken(rawToken));
        token.setExpiresAt(expiresAt);

        return tokenRepository.saveAndFlush(token);
    }
}
