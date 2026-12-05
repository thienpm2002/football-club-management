package com.thienpm.footballclub.auth.service;

import com.thienpm.footballclub.auth.dto.RefreshTokenSessionInfo;
import com.thienpm.footballclub.auth.entity.RefreshToken;
import com.thienpm.footballclub.auth.entity.UserSession;
import com.thienpm.footballclub.auth.repository.RefreshTokenRepository;
import com.thienpm.footballclub.common.token.TokenService;
import com.thienpm.footballclub.config.properties.RefreshTokenProperties;
import com.thienpm.footballclub.user.entity.Role;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import com.thienpm.footballclub.auth.dto.RefreshTokenRotationResult;
import com.thienpm.footballclub.auth.enums.SessionRevokeReason;
import com.thienpm.footballclub.auth.exception.RefreshTokenReuseException;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.enums.AccountStatus;

import java.util.List;
import java.util.Optional;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RefreshTokenServiceTest {

    @Mock
    RefreshTokenRepository refreshTokenRepository;

    RefreshTokenService refreshTokenService;

    @BeforeEach
    void setUp() {
        RefreshTokenProperties properties =
                new RefreshTokenProperties(false, "Lax", "/api/v1/auth", 7);

        TokenService tokenService = new TokenService();

        refreshTokenService = new RefreshTokenService(
                refreshTokenRepository,
                properties,
                tokenService
        );
    }

    // ==================== createRefreshToken() ====================

    /**
     * Trường hợp:
     * Tạo refresh token cho một session đã được lưu,
     * còn hoạt động và chưa hết hạn.
     *
     * Kết quả mong đợi:
     * - Sinh ra raw refresh token hợp lệ.
     * - Lưu refresh token vào database.
     * - Refresh token thuộc đúng session được truyền vào.
     * - Database chỉ lưu hash, không lưu raw token.
     */
    @Test
    void shouldCreateRefreshTokenSuccessfully() {
        // Arrange: chuẩn bị session hợp lệ
        LocalDateTime now = LocalDateTime.now();

        UserSession session = new UserSession();
        session.setId(1L);
        session.setExpiresAt(now.plusDays(7));

        // Act: tạo refresh token
        String rawToken =
                refreshTokenService.createRefreshToken(session);

        // Assert: raw token được sinh ra hợp lệ
        assertNotNull(rawToken);
        assertFalse(rawToken.isBlank());
        assertEquals(43, rawToken.length());

        // Assert: refresh token được lưu vào repository
        ArgumentCaptor<RefreshToken> captor =
                ArgumentCaptor.forClass(RefreshToken.class);

        verify(refreshTokenRepository).save(captor.capture());

        RefreshToken savedToken = captor.getValue();

        // Assert: refresh token thuộc đúng session
        assertEquals(session, savedToken.getSession());

        // Assert: database lưu hash thay vì raw token
        assertNotNull(savedToken.getTokenHash());
        assertEquals(64, savedToken.getTokenHash().length());
        assertNotEquals(rawToken, savedToken.getTokenHash());
    }

    /**
     * Trường hợp:
     * Tạo refresh token cho một session chưa được lưu vào database.
     *
     * Kết quả mong đợi:
     * - Từ chối tạo refresh token.
     * - Không lưu refresh token vào database.
     */
    @Test
    void shouldNotCreateRefreshTokenWhenSessionIsNotPersisted() {
        // Arrange: session chưa có ID
        UserSession session = new UserSession();
        session.setExpiresAt(LocalDateTime.now().plusDays(7));

        // Act & Assert: service phải ném exception
        assertThrows(
                IllegalStateException.class,
                () -> refreshTokenService.createRefreshToken(session)
        );

        // Assert: không được lưu refresh token
        verify(refreshTokenRepository, never()).save(any());
    }

    /**
     * Trường hợp:
     * Tạo refresh token cho một session đã bị thu hồi.
     *
     * Kết quả mong đợi:
     * - Từ chối tạo refresh token.
     * - Không lưu refresh token vào database.
     */
    @Test
    void shouldNotCreateRefreshTokenWhenSessionIsRevoked() {
        // Arrange: session đã bị thu hồi
        LocalDateTime now = LocalDateTime.now();

        UserSession session = new UserSession();
        session.setId(1L);
        session.setExpiresAt(now.plusDays(7));
        session.setRevokedAt(now);

        // Act & Assert: service phải ném exception
        assertThrows(
                IllegalStateException.class,
                () -> refreshTokenService.createRefreshToken(session)
        );

        // Assert: không được lưu refresh token
        verify(refreshTokenRepository, never()).save(any());
    }

    /**
     * Trường hợp:
     * Tạo refresh token cho một session đã hết hạn.
     *
     * Kết quả mong đợi:
     * - Từ chối tạo refresh token.
     * - Không lưu refresh token vào database.
     */
    @Test
    void shouldNotCreateRefreshTokenWhenSessionIsExpired() {
        // Arrange: session đã hết hạn
        UserSession session = new UserSession();
        session.setId(1L);
        session.setExpiresAt(LocalDateTime.now().minusSeconds(1));

        // Act & Assert: service phải ném exception
        assertThrows(
                IllegalStateException.class,
                () -> refreshTokenService.createRefreshToken(session)
        );

        // Assert: không được lưu refresh token
        verify(refreshTokenRepository, never()).save(any());
    }

    /**
     * Trường hợp:
     * Session hết hạn sớm hơn thời hạn cấu hình của refresh token.
     *
     * Kết quả mong đợi:
     * - Refresh token không được sống lâu hơn session.
     * - Thời điểm hết hạn của token bằng thời điểm hết hạn session.
     */
    @Test
    void shouldNotCreateRefreshTokenBeyondSessionExpiration() {
        // Arrange: session chỉ còn thời hạn 3 ngày
        LocalDateTime now = LocalDateTime.now();

        UserSession session = new UserSession();
        session.setId(1L);
        session.setExpiresAt(now.plusDays(3));

        // Act: tạo refresh token
        refreshTokenService.createRefreshToken(session);

        // Assert: lấy refresh token được truyền vào repository
        ArgumentCaptor<RefreshToken> captor =
                ArgumentCaptor.forClass(RefreshToken.class);

        verify(refreshTokenRepository).save(captor.capture());

        RefreshToken savedToken = captor.getValue();

        // Assert: token hết hạn đúng thời điểm session hết hạn
        assertEquals(
                session.getExpiresAt(),
                savedToken.getExpiresAt()
        );
    }

    /**
     * Trường hợp:
     * Session có thời hạn dài hơn thời hạn cấu hình của refresh token.
     *
     * Kết quả mong đợi:
     * - Refresh token hết hạn theo thời hạn cấu hình.
     * - Refresh token hết hạn trước session.
     *
     * Cấu hình hiện tại:
     * Refresh token có thời hạn 7 ngày.
     */
    @Test
    void shouldUseRefreshTokenExpirationWhenItIsEarlierThanSessionExpiration() {
        // Arrange: session có thời hạn 10 ngày
        LocalDateTime now = LocalDateTime.now();

        UserSession session = new UserSession();
        session.setId(1L);
        session.setExpiresAt(now.plusDays(10));

        // Act: tạo refresh token
        refreshTokenService.createRefreshToken(session);

        // Assert: lấy refresh token được truyền vào repository
        ArgumentCaptor<RefreshToken> captor =
                ArgumentCaptor.forClass(RefreshToken.class);

        verify(refreshTokenRepository).save(captor.capture());

        RefreshToken savedToken = captor.getValue();

        // Assert: token hết hạn sau thời điểm tạo
        assertTrue(savedToken.getExpiresAt().isAfter(now));

        // Assert: token hết hạn trước session
        assertTrue(
                savedToken.getExpiresAt()
                        .isBefore(session.getExpiresAt())
        );

        // Assert: token có thời hạn khoảng 7 ngày
        assertEquals(
                7,
                java.time.temporal.ChronoUnit.DAYS.between(
                        now,
                        savedToken.getExpiresAt()
                )
        );
    }

    // ==================== validateAndRotate() ====================

    /**
     * Trường hợp:
     * Refresh token cũ còn hợp lệ, session còn hoạt động
     * và tài khoản người dùng đủ điều kiện sử dụng.
     *
     * Kết quả mong đợi:
     * - Sinh và lưu refresh token mới.
     * - Đánh dấu refresh token cũ đã được sử dụng.
     * - Liên kết token cũ với token mới.
     * - Cập nhật thời điểm hoạt động gần nhất của session.
     * - Trả về raw token mới cùng userId và sessionId.
     */
    @Test
    void shouldRotateRefreshTokenSuccessfully() {
        // Arrange: chuẩn bị user đang hoạt động và đã xác thực email
        User user = new User();
        user.setId(10L);
        user.setAccountStatus(AccountStatus.ACTIVE);
        user.setEmailVerified(true);
        Role role = new Role();
        role.setName("USER");
        user.setRole(role);

        // Arrange: chuẩn bị session còn hiệu lực
        LocalDateTime now = LocalDateTime.now();

        UserSession session = new UserSession();
        session.setId(20L);
        session.setUser(user);
        session.setExpiresAt(now.plusDays(10));

        // Arrange: chuẩn bị refresh token cũ còn hạn và chưa sử dụng
        String rawToken = "old-raw-token";
        String tokenHash = new TokenService().hashToken(rawToken);

        RefreshToken oldToken = new RefreshToken();
        oldToken.setSession(session);
        oldToken.setTokenHash(tokenHash);
        oldToken.setExpiresAt(now.plusDays(5));

        when(refreshTokenRepository.findByTokenHashForUpdate(tokenHash))
                .thenReturn(Optional.of(oldToken));

        // Act: thực hiện xoay refresh token
        RefreshTokenRotationResult result =
                refreshTokenService.validateAndRotate(rawToken);

        // Assert: trả về raw token mới và thông tin đúng
        assertNotNull(result.refreshToken());
        assertFalse(result.refreshToken().isBlank());
        assertNotEquals(rawToken, result.refreshToken());

        assertEquals(10L, result.userId());
        assertEquals(20L, result.sessionId());

        // Assert: token cũ đã được đánh dấu sử dụng
        assertNotNull(oldToken.getUsedAt());

        // Assert: token cũ được liên kết với token mới
        assertNotNull(oldToken.getReplacedBy());

        RefreshToken newToken = oldToken.getReplacedBy();

        // Assert: database chỉ lưu hash của token mới
        assertNotNull(newToken.getTokenHash());
        assertEquals(64, newToken.getTokenHash().length());
        assertNotEquals(result.refreshToken(), newToken.getTokenHash());

        // Assert: session được cập nhật thời điểm hoạt động
        assertNotNull(session.getLastUsedAt());

        // Assert: lưu token mới và cập nhật token cũ
        ArgumentCaptor<RefreshToken> captor =
                ArgumentCaptor.forClass(RefreshToken.class);

        verify(refreshTokenRepository, times(2))
                .save(captor.capture());

        List<RefreshToken> savedTokens = captor.getAllValues();

        assertEquals(2, savedTokens.size());
        assertTrue(savedTokens.contains(oldToken));
        assertTrue(savedTokens.contains(newToken));
    }

    /**
     * Trường hợp:
     * Refresh token đã được sử dụng trước đó nhưng tiếp tục
     * được gửi lên để refresh lần nữa.
     *
     * Kết quả mong đợi:
     * - Phát hiện hành vi sử dụng lại token.
     * - Thu hồi session liên quan.
     * - Ghi nhận lý do thu hồi là SECURITY_EVENT.
     * - Ném RefreshTokenReuseException.
     * - Không tạo refresh token mới.
     */
    @Test
    void shouldRevokeSessionWhenRefreshTokenIsReused() {
        // Arrange: chuẩn bị user và session
        User user = new User();
        user.setId(10L);
        user.setAccountStatus(AccountStatus.ACTIVE);
        user.setEmailVerified(true);

        UserSession session = new UserSession();
        session.setId(20L);
        session.setUser(user);
        session.setExpiresAt(LocalDateTime.now().plusDays(10));

        // Arrange: token cũ đã được sử dụng
        String rawToken = "reused-raw-token";
        String tokenHash = new TokenService().hashToken(rawToken);

        RefreshToken oldToken = new RefreshToken();
        oldToken.setSession(session);
        oldToken.setTokenHash(tokenHash);
        oldToken.setExpiresAt(LocalDateTime.now().plusDays(5));
        oldToken.setUsedAt(LocalDateTime.now().minusMinutes(1));

        when(refreshTokenRepository.findByTokenHashForUpdate(tokenHash))
                .thenReturn(Optional.of(oldToken));

        // Act & Assert: service phát hiện reuse và ném exception
        assertThrows(
                RefreshTokenReuseException.class,
                () -> refreshTokenService.validateAndRotate(rawToken)
        );

        // Assert: session bị thu hồi
        assertNotNull(session.getRevokedAt());

        // Assert: lý do thu hồi là sự kiện bảo mật
        assertEquals(
                SessionRevokeReason.SECURITY_EVENT,
                session.getRevokeReason()
        );

        // Assert: không tạo hoặc lưu token mới
        verify(refreshTokenRepository, never())
                .save(any(RefreshToken.class));
    }

    /**
     * Trường hợp:
     * Raw refresh token được gửi lên nhưng không tồn tại
     * trong database.
     *
     * Kết quả mong đợi:
     * - Từ chối refresh.
     * - Ném BusinessException với mã INVALID_REFRESH_TOKEN.
     * - Không tạo refresh token mới.
     */
    @Test
    void shouldRejectRefreshWhenTokenDoesNotExist() {
        // Arrange: chuẩn bị token không tồn tại trong database
        String rawToken = "unknown-raw-token";
        String tokenHash = new TokenService().hashToken(rawToken);

        when(refreshTokenRepository.findByTokenHashForUpdate(tokenHash))
                .thenReturn(Optional.empty());

        // Act & Assert: service phải từ chối token
        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> refreshTokenService.validateAndRotate(rawToken)
        );

        // Assert: không tạo hoặc lưu token mới
        verify(refreshTokenRepository, never())
                .save(any(RefreshToken.class));
    }

    /**
     * Trường hợp:
     * Người dùng gửi raw refresh token bằng null.
     *
     * Kết quả mong đợi:
     * - Từ chối refresh token.
     * - Không truy vấn database.
     * - Không tạo refresh token mới.
     */
    @Test
    void shouldRejectRefreshWhenRawTokenIsNull() {
        // Act & Assert
        assertThrows(
                BusinessException.class,
                () -> refreshTokenService.validateAndRotate(null)
        );

        // Assert: không cần truy vấn database
        verifyNoInteractions(refreshTokenRepository);
    }

    /**
     * Trường hợp:
     * Người dùng gửi raw refresh token rỗng hoặc chỉ chứa khoảng trắng.
     *
     * Kết quả mong đợi:
     * - Từ chối refresh token.
     * - Không truy vấn database.
     * - Không tạo refresh token mới.
     */
    @Test
    void shouldRejectRefreshWhenRawTokenIsBlank() {
        // Act & Assert
        assertThrows(
                BusinessException.class,
                () -> refreshTokenService.validateAndRotate("   ")
        );

        // Assert: không cần truy vấn database
        verifyNoInteractions(refreshTokenRepository);
    }

    /**
     * Trường hợp:
     * Refresh token đã bị thu hồi trước đó.
     *
     * Kết quả mong đợi:
     * - Từ chối refresh token.
     * - Không tạo refresh token mới.
     */
    @Test
    void shouldRejectRefreshWhenTokenIsRevoked() {
        // Arrange: chuẩn bị token hợp lệ rồi thu hồi token
        RefreshToken token = prepareValidRefreshToken(
                "revoked-raw-token"
        );

        token.setRevokedAt(LocalDateTime.now());

        // Act & Assert
        assertThrows(
                BusinessException.class,
                () -> refreshTokenService.validateAndRotate(
                        "revoked-raw-token"
                )
        );

        // Assert: không tạo hoặc lưu token mới
        verify(refreshTokenRepository, never())
                .save(any(RefreshToken.class));
    }

    /**
     * Trường hợp:
     * Refresh token đã hết hạn.
     *
     * Kết quả mong đợi:
     * - Từ chối refresh token.
     * - Không tạo refresh token mới.
     */
    @Test
    void shouldRejectRefreshWhenTokenIsExpired() {
        // Arrange: chuẩn bị token rồi đặt thời điểm hết hạn trong quá khứ
        RefreshToken token = prepareValidRefreshToken(
                "expired-raw-token"
        );

        token.setExpiresAt(LocalDateTime.now().minusSeconds(1));

        // Act & Assert
        assertThrows(
                BusinessException.class,
                () -> refreshTokenService.validateAndRotate(
                        "expired-raw-token"
                )
        );

        // Assert: không tạo hoặc lưu token mới
        verify(refreshTokenRepository, never())
                .save(any(RefreshToken.class));
    }

    /**
     * Trường hợp:
     * Session liên quan đến refresh token đã bị thu hồi.
     *
     * Kết quả mong đợi:
     * - Từ chối refresh token.
     * - Không tạo refresh token mới.
     */
    @Test
    void shouldRejectRefreshWhenSessionIsRevoked() {
        // Arrange: chuẩn bị token và thu hồi session
        RefreshToken token = prepareValidRefreshToken(
                "session-revoked-raw-token"
        );

        token.getSession().setRevokedAt(LocalDateTime.now());

        // Act & Assert
        assertThrows(
                BusinessException.class,
                () -> refreshTokenService.validateAndRotate(
                        "session-revoked-raw-token"
                )
        );

        // Assert: không tạo hoặc lưu token mới
        verify(refreshTokenRepository, never())
                .save(any(RefreshToken.class));
    }

    /**
     * Trường hợp:
     * Session liên quan đến refresh token đã hết hạn.
     *
     * Kết quả mong đợi:
     * - Từ chối refresh token.
     * - Không tạo refresh token mới.
     */
    @Test
    void shouldRejectRefreshWhenSessionIsExpired() {
        // Arrange: chuẩn bị token rồi cho session hết hạn
        RefreshToken token = prepareValidRefreshToken(
                "session-expired-raw-token"
        );

        token.getSession()
                .setExpiresAt(LocalDateTime.now().minusSeconds(1));

        // Act & Assert
        assertThrows(
                BusinessException.class,
                () -> refreshTokenService.validateAndRotate(
                        "session-expired-raw-token"
                )
        );

        // Assert: không tạo hoặc lưu token mới
        verify(refreshTokenRepository, never())
                .save(any(RefreshToken.class));
    }

    /**
     * Trường hợp:
     * Tài khoản liên quan đến session không còn trạng thái ACTIVE.
     *
     * Kết quả mong đợi:
     * - Từ chối refresh token.
     * - Không tạo refresh token mới.
     */
    @Test
    void shouldRejectRefreshWhenUserAccountIsNotActive() {
        // Arrange: chuẩn bị token và chuyển tài khoản sang trạng thái khác ACTIVE
        RefreshToken token = prepareValidRefreshToken(
                "inactive-user-raw-token"
        );

        AccountStatus nonActiveStatus = java.util.Arrays
                .stream(AccountStatus.values())
                .filter(status -> status != AccountStatus.ACTIVE)
                .findFirst()
                .orElseThrow();

        token.getSession()
                .getUser()
                .setAccountStatus(nonActiveStatus);

        // Act & Assert
        assertThrows(
                BusinessException.class,
                () -> refreshTokenService.validateAndRotate(
                        "inactive-user-raw-token"
                )
        );

        // Assert: không tạo hoặc lưu token mới
        verify(refreshTokenRepository, never())
                .save(any(RefreshToken.class));
    }

    /**
     * Trường hợp:
     * Tài khoản chưa xác thực email nhưng gửi refresh token.
     *
     * Kết quả mong đợi:
     * - Từ chối refresh token.
     * - Không tạo refresh token mới.
     */
    @Test
    void shouldRejectRefreshWhenUserEmailIsNotVerified() {
        // Arrange: chuẩn bị token và bỏ trạng thái xác thực email
        RefreshToken token = prepareValidRefreshToken(
                "unverified-email-raw-token"
        );

        token.getSession()
                .getUser()
                .setEmailVerified(false);

        // Act & Assert
        assertThrows(
                BusinessException.class,
                () -> refreshTokenService.validateAndRotate(
                        "unverified-email-raw-token"
                )
        );

        // Assert: không tạo hoặc lưu token mới
        verify(refreshTokenRepository, never())
                .save(any(RefreshToken.class));
    }

    /**
     * Hàm hỗ trợ:
     * Tạo một refresh token có đầy đủ dữ liệu hợp lệ để dùng
     * làm dữ liệu đầu vào cho các test validation.
     *
     * Token được mock là đã tồn tại trong database.
     */
    private RefreshToken prepareValidRefreshToken(String rawToken) {
        LocalDateTime now = LocalDateTime.now();

        User user = new User();
        user.setId(10L);
        user.setAccountStatus(AccountStatus.ACTIVE);
        user.setEmailVerified(true);

        UserSession session = new UserSession();
        session.setId(20L);
        session.setUser(user);
        session.setExpiresAt(now.plusDays(10));

        String tokenHash = new TokenService().hashToken(rawToken);

        RefreshToken token = new RefreshToken();
        token.setSession(session);
        token.setTokenHash(tokenHash);
        token.setExpiresAt(now.plusDays(5));

        when(refreshTokenRepository.findByTokenHashForUpdate(tokenHash))
                .thenReturn(Optional.of(token));

        return token;
    }

    // ==================== findSessionInfoForUpdate() ====================

    @Test
    void shouldFindSessionInfoWhenRefreshTokenExists() {
        // Arrange
        String rawToken = "valid-refresh-token";
        String tokenHash = new TokenService().hashToken(rawToken);

        User user = new User();
        user.setId(10L);

        UserSession session = new UserSession();
        session.setId(20L);
        session.setUser(user);

        RefreshToken refreshToken = new RefreshToken();
        refreshToken.setSession(session);
        refreshToken.setTokenHash(tokenHash);

        when(refreshTokenRepository.findByTokenHashForUpdate(tokenHash))
                .thenReturn(Optional.of(refreshToken));

        // Act
        RefreshTokenSessionInfo result =
                refreshTokenService.findSessionInfoForUpdate(rawToken);

        // Assert
        assertNotNull(result);
        assertEquals(20L, result.sessionId());
        assertEquals(10L, result.userId());

        verify(refreshTokenRepository)
                .findByTokenHashForUpdate(tokenHash);
    }

    @Test
    void shouldReturnNullWhenRefreshTokenDoesNotExist() {
        // Arrange
        String rawToken = "unknown-refresh-token";
        String tokenHash = new TokenService().hashToken(rawToken);

        when(refreshTokenRepository.findByTokenHashForUpdate(tokenHash))
                .thenReturn(Optional.empty());

        // Act
        RefreshTokenSessionInfo result =
                refreshTokenService.findSessionInfoForUpdate(rawToken);

        // Assert
        assertNull(result);

        verify(refreshTokenRepository)
                .findByTokenHashForUpdate(tokenHash);
    }

    @Test
    void shouldReturnNullWhenRawTokenIsNull() {
        // Act
        RefreshTokenSessionInfo result =
                refreshTokenService.findSessionInfoForUpdate(null);

        // Assert
        assertNull(result);

        verifyNoInteractions(refreshTokenRepository);
    }

    @Test
    void shouldReturnNullWhenRawTokenIsBlank() {
        // Act
        RefreshTokenSessionInfo result =
                refreshTokenService.findSessionInfoForUpdate("   ");

        // Assert
        assertNull(result);

        verifyNoInteractions(refreshTokenRepository);
    }

    // ==================== revokeAllRefreshTokens() ====================

    @Test
    void shouldRevokeAllRefreshTokensForSession() {
        // Arrange
        Long sessionId = 20L;

        // Act
        refreshTokenService.revokeAllRefreshTokens(sessionId);

        // Assert
        verify(refreshTokenRepository)
                .revokeAllActiveTokens(
                        eq(sessionId),
                        any(LocalDateTime.class)
                );
    }

    @Test
    void shouldThrowExceptionWhenSessionIdIsNull() {
        // Act & Assert
        assertThrows(
                IllegalArgumentException.class,
                () -> refreshTokenService.revokeAllRefreshTokens(null)
        );

        verifyNoInteractions(refreshTokenRepository);
    }

}



