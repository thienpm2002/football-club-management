package com.thienpm.footballclub.auth.service;

import com.thienpm.footballclub.auth.entity.UserSession;
import com.thienpm.footballclub.auth.enums.SessionRevokeReason;
import com.thienpm.footballclub.auth.repository.UserSessionRepository;
import com.thienpm.footballclub.config.properties.SessionProperties;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.enums.AccountStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserSessionServiceTest {

    @Mock
    private UserSessionRepository userSessionRepository;

    @Mock
    private RefreshTokenService refreshTokenService;

    @Mock
    private SessionProperties sessionProperties;

    @InjectMocks
    private UserSessionService userSessionService;

    private User user;

    @BeforeEach
    void setUp() {
        // Tạo user mock, chỉ stub getter trong test cần sử dụng.
        user = mock(User.class);
    }

    // ==================== CREATE SESSION ====================

    @Test
    @DisplayName("Tạo session thành công")
    void shouldCreateSessionSuccessfully() {
        // User đã persist và ACTIVE thì session được tạo với thông tin thiết bị.
        when(user.getId()).thenReturn(1L);
        when(user.getAccountStatus()).thenReturn(AccountStatus.ACTIVE);
        when(sessionProperties.expirationDays()).thenReturn(30L);

        when(userSessionRepository.save(any(UserSession.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        UserSession result = userSessionService.createSession(
                user,
                "Chrome on Windows",
                "Mozilla/5.0",
                "127.0.0.1"
        );

        assertNotNull(result);
        assertSame(user, result.getUser());
        assertEquals("Chrome on Windows", result.getDeviceName());
        assertEquals("Mozilla/5.0", result.getUserAgent());
        assertEquals("127.0.0.1", result.getIpAddress());
        assertNotNull(result.getExpiresAt());
        assertTrue(result.getExpiresAt().isAfter(LocalDateTime.now()));

        verify(userSessionRepository).save(any(UserSession.class));
        verifyNoInteractions(refreshTokenService);
    }

    @Test
    @DisplayName("Từ chối tạo session khi user null")
    void shouldRejectCreatingSessionWhenUserIsNull() {
        // Không thể tạo session khi không có user.
        assertThrows(
                IllegalArgumentException.class,
                () -> userSessionService.createSession(
                        null,
                        "Device",
                        "User-Agent",
                        "127.0.0.1"
                )
        );

        verifyNoInteractions(userSessionRepository, refreshTokenService);
    }

    @Test
    @DisplayName("Từ chối tạo session khi user chưa persist")
    void shouldRejectCreatingSessionWhenUserIsNotPersisted() {
        // User chưa có ID database thì không được tạo session.
        when(user.getId()).thenReturn(null);

        assertThrows(
                IllegalArgumentException.class,
                () -> userSessionService.createSession(
                        user,
                        "Device",
                        "User-Agent",
                        "127.0.0.1"
                )
        );

        verifyNoInteractions(userSessionRepository, refreshTokenService);
    }

    @Test
    @DisplayName("Từ chối tạo session khi tài khoản không ACTIVE")
    void shouldRejectCreatingSessionWhenAccountIsNotActive() {
        // Tài khoản không ACTIVE thì không được tạo session đăng nhập.
        when(user.getId()).thenReturn(1L);
        when(user.getAccountStatus()).thenReturn(AccountStatus.DISABLED);

        assertThrows(
                IllegalStateException.class,
                () -> userSessionService.createSession(
                        user,
                        "Device",
                        "User-Agent",
                        "127.0.0.1"
                )
        );

        verifyNoInteractions(userSessionRepository, refreshTokenService);
    }

    // ==================== REVOKE SESSION ====================

    @Test
    @DisplayName("Thu hồi session thành công")
    void shouldRevokeSessionSuccessfully() {
        // Session chưa bị revoke thì cập nhật thời điểm, lý do và revoke refresh token.
        Long sessionId = 10L;
        Long userId = 1L;
        SessionRevokeReason reason = SessionRevokeReason.LOGOUT;

        UserSession session = mock(UserSession.class);

        when(userSessionRepository.findByIdAndUser_Id(sessionId, userId))
                .thenReturn(Optional.of(session));

        when(session.getRevokedAt()).thenReturn(null);

        userSessionService.revokeSession(sessionId, userId, reason);

        verify(session).setRevokedAt(any(LocalDateTime.class));
        verify(session).setRevokeReason(reason);
        verify(refreshTokenService).revokeAllRefreshTokens(sessionId);
    }

    @Test
    @DisplayName("Không làm gì khi session không tồn tại")
    void shouldDoNothingWhenSessionDoesNotExist() {
        // Session không tồn tại thì logout vẫn hoàn tất bình thường.
        Long sessionId = 10L;
        Long userId = 1L;

        when(userSessionRepository.findByIdAndUser_Id(sessionId, userId))
                .thenReturn(Optional.empty());

        userSessionService.revokeSession(
                sessionId,
                userId,
                SessionRevokeReason.LOGOUT
        );

        verifyNoInteractions(refreshTokenService);
    }

    @Test
    @DisplayName("Không cập nhật session đã revoke nhưng vẫn revoke refresh token")
    void shouldNotUpdateAlreadyRevokedSession() {
        // Session đã revoke thì giữ nguyên thời điểm và lý do cũ.
        Long sessionId = 10L;
        Long userId = 1L;

        UserSession session = mock(UserSession.class);

        when(userSessionRepository.findByIdAndUser_Id(sessionId, userId))
                .thenReturn(Optional.of(session));

        when(session.getRevokedAt())
                .thenReturn(LocalDateTime.now().minusMinutes(5));

        userSessionService.revokeSession(
                sessionId,
                userId,
                SessionRevokeReason.LOGOUT
        );

        verify(session, never()).setRevokedAt(any(LocalDateTime.class));
        verify(session, never()).setRevokeReason(any());

        verify(refreshTokenService).revokeAllRefreshTokens(sessionId);
    }

    @Test
    @DisplayName("Từ chối revoke session khi session ID null")
    void shouldRejectRevokingSessionWhenSessionIdIsNull() {
        // Session ID bắt buộc phải có.
        assertThrows(
                IllegalArgumentException.class,
                () -> userSessionService.revokeSession(
                        null,
                        1L,
                        SessionRevokeReason.LOGOUT
                )
        );

        verifyNoInteractions(userSessionRepository, refreshTokenService);
    }

    @Test
    @DisplayName("Từ chối revoke session khi user ID null")
    void shouldRejectRevokingSessionWhenUserIdIsNull() {
        // User ID bắt buộc phải có để đảm bảo chỉ revoke session của đúng user.
        assertThrows(
                IllegalArgumentException.class,
                () -> userSessionService.revokeSession(
                        10L,
                        null,
                        SessionRevokeReason.LOGOUT
                )
        );

        verifyNoInteractions(userSessionRepository, refreshTokenService);
    }

    @Test
    @DisplayName("Từ chối revoke session khi reason null")
    void shouldRejectRevokingSessionWhenReasonIsNull() {
        // Lý do revoke bắt buộc phải có.
        assertThrows(
                IllegalArgumentException.class,
                () -> userSessionService.revokeSession(
                        10L,
                        1L,
                        null
                )
        );

        verifyNoInteractions(userSessionRepository, refreshTokenService);
    }

    // ==================== REVOKE ALL SESSIONS ====================

    @Test
    @DisplayName("Thu hồi tất cả session của user")
    void shouldRevokeAllSessionsSuccessfully() {
        // Tất cả session chưa revoke được cập nhật cùng thời điểm và revoke refresh token.
        Long userId = 1L;
        SessionRevokeReason reason = SessionRevokeReason.PASSWORD_CHANGED;

        UserSession session1 = mock(UserSession.class);
        UserSession session2 = mock(UserSession.class);

        when(session1.getId()).thenReturn(10L);
        when(session2.getId()).thenReturn(20L);

        when(session1.getRevokedAt()).thenReturn(null);
        when(session2.getRevokedAt()).thenReturn(null);

        when(userSessionRepository.findAllByUser_Id(userId))
                .thenReturn(List.of(session1, session2));

        userSessionService.revokeAllSessions(userId, reason);

        verify(session1).setRevokedAt(any(LocalDateTime.class));
        verify(session1).setRevokeReason(reason);

        verify(session2).setRevokedAt(any(LocalDateTime.class));
        verify(session2).setRevokeReason(reason);

        verify(refreshTokenService).revokeAllRefreshTokens(10L);
        verify(refreshTokenService).revokeAllRefreshTokens(20L);
    }

    @Test
    @DisplayName("Không cập nhật session đã revoke khi revoke tất cả")
    void shouldNotUpdateAlreadyRevokedSessions() {
        // Session đã revoke giữ nguyên trạng thái nhưng refresh token vẫn được thu hồi.
        Long userId = 1L;

        UserSession session = mock(UserSession.class);

        when(session.getId()).thenReturn(10L);
        when(session.getRevokedAt())
                .thenReturn(LocalDateTime.now().minusMinutes(5));

        when(userSessionRepository.findAllByUser_Id(userId))
                .thenReturn(List.of(session));

        userSessionService.revokeAllSessions(
                userId,
                SessionRevokeReason.PASSWORD_CHANGED
        );

        verify(session, never()).setRevokedAt(any(LocalDateTime.class));
        verify(session, never()).setRevokeReason(any());

        verify(refreshTokenService).revokeAllRefreshTokens(10L);
    }

    @Test
    @DisplayName("Không xử lý khi user không có session")
    void shouldDoNothingWhenUserHasNoSessions() {
        // User không có session thì không có thao tác revoke nào cần thực hiện.
        when(userSessionRepository.findAllByUser_Id(1L))
                .thenReturn(List.of());

        userSessionService.revokeAllSessions(
                1L,
                SessionRevokeReason.PASSWORD_CHANGED
        );

        verifyNoInteractions(refreshTokenService);
    }

    @Test
    @DisplayName("Từ chối revoke tất cả session khi user ID null")
    void shouldRejectRevokingAllSessionsWhenUserIdIsNull() {
        // User ID bắt buộc phải có.
        assertThrows(
                IllegalArgumentException.class,
                () -> userSessionService.revokeAllSessions(
                        null,
                        SessionRevokeReason.PASSWORD_CHANGED
                )
        );

        verifyNoInteractions(userSessionRepository, refreshTokenService);
    }

    @Test
    @DisplayName("Từ chối revoke tất cả session khi reason null")
    void shouldRejectRevokingAllSessionsWhenReasonIsNull() {
        // Lý do revoke bắt buộc phải có.
        assertThrows(
                IllegalArgumentException.class,
                () -> userSessionService.revokeAllSessions(1L, null)
        );

        verifyNoInteractions(userSessionRepository, refreshTokenService);
    }
}
