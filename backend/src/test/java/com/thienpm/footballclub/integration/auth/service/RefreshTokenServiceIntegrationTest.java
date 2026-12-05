
package com.thienpm.footballclub.integration.auth.service;

import com.thienpm.footballclub.auth.dto.RefreshTokenRotationResult;
import com.thienpm.footballclub.auth.entity.RefreshToken;
import com.thienpm.footballclub.auth.entity.UserSession;
import com.thienpm.footballclub.auth.repository.RefreshTokenRepository;
import com.thienpm.footballclub.auth.repository.UserSessionRepository;
import com.thienpm.footballclub.auth.service.RefreshTokenService;
import com.thienpm.footballclub.common.token.TokenService;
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
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.time.temporal.ChronoUnit;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class RefreshTokenServiceIntegrationTest {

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

    @Autowired
    private EntityManager entityManager;

    // ==================== createRefreshToken() ====================

    /**
     * Trường hợp:
     * User có role USER và session còn hiệu lực.
     *
     * Kết quả mong đợi:
     * - Refresh token được tạo và lưu xuống database.
     * - Database chỉ lưu hash của refresh token.
     * - Refresh token có thời hạn 7 ngày.
     * - Refresh token hết hạn trước session.
     */
    @Test
    void shouldCreateAndPersistRefreshToken() {
        // Arrange
        Role role = roleRepository.findByName("USER")
                .orElseThrow();

        User user = new User();
        user.setRole(role);
        user.setEmail("integration-" + UUID.randomUUID() + "@test.com");
        user.setDisplayName("Integration Test User");
        user.setEmailVerified(true);
        user.setAccountStatus(AccountStatus.ACTIVE);

        userRepository.saveAndFlush(user);

        LocalDateTime sessionExpiration = LocalDateTime.now().plusDays(30);

        UserSession session = new UserSession();
        session.setUser(user);
        session.setExpiresAt(sessionExpiration);

        userSessionRepository.saveAndFlush(session);

        LocalDateTime beforeCreate = LocalDateTime.now();

        // Act
        String rawToken = refreshTokenService.createRefreshToken(session);

        // Assert
        assertNotNull(rawToken);
        assertFalse(rawToken.isBlank());

        // Verify refresh token được lưu bằng hash
        String tokenHash = tokenService.hashToken(rawToken);

        RefreshToken savedToken = refreshTokenRepository
                .findByTokenHashForUpdate(tokenHash)
                .orElseThrow();

        assertEquals(tokenHash, savedToken.getTokenHash());
        assertNotEquals(rawToken, savedToken.getTokenHash());

        assertEquals(session.getId(), savedToken.getSession().getId());

        // Verify thời hạn refresh token
        assertTrue(savedToken.getExpiresAt().isAfter(beforeCreate.plusDays(6)));
        assertTrue(savedToken.getExpiresAt().isBefore(beforeCreate.plusDays(8)));

        assertTrue(savedToken.getExpiresAt().isBefore(sessionExpiration));
    }

    // ==================== validateAndRotate() ====================

    /**
     * Trường hợp:
     * Refresh token cũ còn hiệu lực, session còn hiệu lực,
     * user đang active và đã xác minh email.
     *
     * Kết quả mong đợi:
     * - Refresh token cũ được đánh dấu đã sử dụng.
     * - Refresh token cũ liên kết với token mới.
     * - Refresh token mới được lưu xuống database.
     * - Session được cập nhật thời điểm sử dụng gần nhất.
     */
    @Test
    void shouldRotateRefreshTokenSuccessfully() {
        // Arrange
        Role role = roleRepository.findByName("USER")
                .orElseThrow();

        User user = new User();
        user.setRole(role);
        user.setEmail("rotate-" + UUID.randomUUID() + "@test.com");
        user.setDisplayName("Rotate Integration Test");
        user.setEmailVerified(true);
        user.setAccountStatus(AccountStatus.ACTIVE);

        userRepository.saveAndFlush(user);

        LocalDateTime now = LocalDateTime.now();

        UserSession session = new UserSession();
        session.setUser(user);
        session.setExpiresAt(now.plusDays(30));

        userSessionRepository.saveAndFlush(session);

        String oldRawToken = tokenService.generateRawToken();
        String oldTokenHash = tokenService.hashToken(oldRawToken);

        RefreshToken oldToken = new RefreshToken();
        oldToken.setSession(session);
        oldToken.setTokenHash(oldTokenHash);
        oldToken.setExpiresAt(now.plusDays(5));

        refreshTokenRepository.saveAndFlush(oldToken);

        // Act
        RefreshTokenRotationResult result =
                refreshTokenService.validateAndRotate(oldRawToken);

        // Assert
        assertNotNull(result);
        assertNotNull(result.refreshToken());

        assertEquals(user.getId(), result.userId());
        assertEquals(session.getId(), result.sessionId());

        // Verify token cũ đã được đánh dấu sử dụng
        assertNotNull(oldToken.getUsedAt());

        // Verify token cũ đã liên kết với token mới
        assertNotNull(oldToken.getReplacedBy());

        // Verify token mới được lưu xuống database
        String newTokenHash = tokenService.hashToken(result.refreshToken());

        RefreshToken newToken = refreshTokenRepository
                .findByTokenHashForUpdate(newTokenHash)
                .orElseThrow();

        assertNotEquals(oldRawToken, result.refreshToken());
        assertNotEquals(result.refreshToken(), newToken.getTokenHash());

        assertEquals(session.getId(), newToken.getSession().getId());

        // Verify quan hệ thay thế giữa hai token
        assertEquals(newToken.getId(), oldToken.getReplacedBy().getId());

        // Verify session đã cập nhật thời điểm sử dụng
        assertNotNull(session.getLastUsedAt());
    }

    // ==================== revokeAllRefreshTokens() ====================

    /**
     * Trường hợp:
     * Một session có ba refresh token:
     * - Token A đang active.
     * - Token B đã được sử dụng.
     * - Token C đã bị revoke trước đó.
     *
     * Kết quả mong đợi:
     * - Token A được revoke.
     * - Token B không bị thay đổi trạng thái revoke.
     * - Token C giữ nguyên thời điểm revoke ban đầu.
     */
    @Test
    void shouldRevokeOnlyActiveRefreshTokensOfSession() {
        // Arrange
        Role role = roleRepository.findByName("USER")
                .orElseThrow();

        User user = new User();
        user.setRole(role);
        user.setEmail("revoke-" + UUID.randomUUID() + "@test.com");
        user.setDisplayName("Revoke Integration Test");
        user.setEmailVerified(true);
        user.setAccountStatus(AccountStatus.ACTIVE);

        userRepository.saveAndFlush(user);

        UserSession session = new UserSession();
        session.setUser(user);
        session.setExpiresAt(LocalDateTime.now().plusDays(30));

        userSessionRepository.saveAndFlush(session);

        RefreshToken activeToken = createRefreshTokenEntity(session);
        RefreshToken usedToken = createRefreshTokenEntity(session);
        RefreshToken revokedToken = createRefreshTokenEntity(session);

        // Lưu token trước để database tạo issued_at
        refreshTokenRepository.saveAllAndFlush(
                List.of(activeToken, usedToken, revokedToken)
        );

        // Thiết lập trạng thái sau khi token đã được phát hành
        LocalDateTime now = LocalDateTime.now();

        usedToken.setUsedAt(now.plusMinutes(1));

        // Chuẩn hóa thời gian theo độ chính xác millisecond của database
        LocalDateTime previousRevokedAt = now
                .plusMinutes(2)
                .truncatedTo(ChronoUnit.MILLIS);

        revokedToken.setRevokedAt(previousRevokedAt);

        refreshTokenRepository.saveAllAndFlush(
                List.of(usedToken, revokedToken)
        );

        // Act
        refreshTokenService.revokeAllRefreshTokens(session.getId());

        // Làm mới Persistence Context để đọc trạng thái thực tế từ database
        entityManager.clear();

        // Verify
        RefreshToken updatedActiveToken = refreshTokenRepository
                .findById(activeToken.getId())
                .orElseThrow();

        RefreshToken updatedUsedToken = refreshTokenRepository
                .findById(usedToken.getId())
                .orElseThrow();

        RefreshToken updatedRevokedToken = refreshTokenRepository
                .findById(revokedToken.getId())
                .orElseThrow();

        // Token đang active phải được revoke
        assertNotNull(updatedActiveToken.getRevokedAt());

        // Token đã sử dụng không bị revoke thêm
        assertNull(updatedUsedToken.getRevokedAt());

        // Token đã revoke trước đó phải giữ nguyên thời điểm revoke
        assertEquals(
                previousRevokedAt,
                updatedRevokedToken.getRevokedAt()
        );
    }

    // ==================== Test Helper ====================

    private RefreshToken createRefreshTokenEntity(UserSession session) {
        RefreshToken refreshToken = new RefreshToken();

        refreshToken.setSession(session);
        refreshToken.setTokenHash(
                tokenService.hashToken(UUID.randomUUID().toString())
        );
        refreshToken.setExpiresAt(
                LocalDateTime.now().plusDays(7)
        );

        return refreshToken;
    }
}

