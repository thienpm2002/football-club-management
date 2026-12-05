package com.thienpm.footballclub.auth.service;

import com.thienpm.footballclub.auth.entity.EmailVerificationToken;
import com.thienpm.footballclub.auth.repository.EmailVerificationTokenRepository;
import com.thienpm.footballclub.common.email.EmailService;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.common.token.TokenService;
import com.thienpm.footballclub.config.properties.EmailVerificationProperties;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.enums.AccountStatus;
import com.thienpm.footballclub.user.repository.UserRepository;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EmailVerificationServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private EmailVerificationTokenRepository tokenRepository;

    @Mock
    private EmailService emailService;

    @Mock
    private EmailVerificationProperties properties;

    @Mock
    private TokenService tokenService;

    @InjectMocks
    private EmailVerificationService emailVerificationService;

    // ==================== sendVerificationEmail() ====================

    /**
     * Trường hợp:
     * User đã được lưu, email chưa xác minh và không còn cooldown.
     *
     * Kết quả mong đợi:
     * - Token cũ chưa sử dụng được thu hồi.
     * - Token mới được tạo và lưu.
     * - Email xác minh được gửi.
     * - Trả về true.
     */
    @Test
    void shouldSendVerificationEmailSuccessfully() {
        User user = mock(User.class);
        User lockedUser = mock(User.class);

        when(user.getId()).thenReturn(1L);
        when(lockedUser.getId()).thenReturn(1L);
        when(lockedUser.getEmail()).thenReturn("user@test.com");
        when(lockedUser.isEmailVerified()).thenReturn(false);

        when(userRepository.findByIdForUpdate(1L))
                .thenReturn(Optional.of(lockedUser));

        when(tokenRepository
                .findFirstByUser_IdOrderByCreatedAtDesc(1L))
                .thenReturn(Optional.empty());

        when(tokenService.generateRawToken())
                .thenReturn("raw-verification-token");

        when(tokenService.hashToken("raw-verification-token"))
                .thenReturn("hashed-verification-token");

        when(properties.expirationMinutes())
                .thenReturn(15L);

        when(properties.verificationUrl())
                .thenReturn("http://localhost:5173/verify-email");

        boolean result =
                emailVerificationService.sendVerificationEmail(user);

        assertTrue(result);

        verify(tokenRepository)
                .revokeAllUnusedTokensByUserId(
                        eq(1L),
                        any(LocalDateTime.class)
                );

        verify(tokenRepository).save(argThat(token ->
                "hashed-verification-token".equals(token.getTokenHash())
                        && token.getUser() == lockedUser
                        && token.getExpiresAt() != null
        ));

        verify(emailService).sendHtmlEmail(
                eq("user@test.com"),
                eq("CLB Bóng Đá Phú Mỹ - Xác minh địa chỉ email"),
                argThat(content ->
                        content.contains("raw-verification-token")
                                && content.contains("15 phút")
                )
        );
    }

    /**
     * Trường hợp:
     * User chưa được lưu vào database.
     *
     * Kết quả mong đợi:
     * - Ném IllegalArgumentException.
     * - Không truy vấn database.
     * - Không gửi email.
     */
    @Test
    void shouldRejectSendingVerificationEmailForUnpersistedUser() {
        User user = mock(User.class);

        when(user.getId()).thenReturn(null);

        assertThrows(
                IllegalArgumentException.class,
                () -> emailVerificationService.sendVerificationEmail(user)
        );

        verifyNoInteractions(
                userRepository,
                tokenRepository,
                emailService,
                tokenService
        );
    }

    /**
     * Trường hợp:
     * User đã được lưu nhưng không tồn tại khi truy vấn khóa.
     *
     * Kết quả mong đợi:
     * - Ném BusinessException.
     * - Không tạo token.
     * - Không gửi email.
     */
    @Test
    void shouldRejectSendingVerificationEmailWhenUserDoesNotExist() {
        User user = mock(User.class);

        when(user.getId()).thenReturn(1L);

        when(userRepository.findByIdForUpdate(1L))
                .thenReturn(Optional.empty());

        assertThrows(
                BusinessException.class,
                () -> emailVerificationService.sendVerificationEmail(user)
        );

        verify(tokenRepository, never()).save(any());
        verify(emailService, never())
                .sendHtmlEmail(anyString(), anyString(), anyString());
    }

    /**
     * Trường hợp:
     * Email của user đã được xác minh.
     *
     * Kết quả mong đợi:
     * - Trả về false.
     * - Không tạo token mới.
     * - Không gửi email.
     */
    @Test
    void shouldNotSendVerificationEmailWhenEmailIsAlreadyVerified() {
        User user = mock(User.class);
        User lockedUser = mock(User.class);

        when(user.getId()).thenReturn(1L);
        when(lockedUser.isEmailVerified()).thenReturn(true);

        when(userRepository.findByIdForUpdate(1L))
                .thenReturn(Optional.of(lockedUser));

        boolean result =
                emailVerificationService.sendVerificationEmail(user);

        assertFalse(result);

        verifyNoInteractions(tokenRepository, emailService, tokenService);
    }

    /**
     * Trường hợp:
     * Token xác minh gần nhất vẫn nằm trong thời gian cooldown.
     *
     * Kết quả mong đợi:
     * - Trả về false.
     * - Không tạo token mới.
     * - Không gửi email.
     */
    @Test
    void shouldNotSendVerificationEmailDuringCooldown() {
        User user = mock(User.class);
        User lockedUser = mock(User.class);
        EmailVerificationToken latestToken =
                mock(EmailVerificationToken.class);

        when(user.getId()).thenReturn(1L);
        when(lockedUser.getId()).thenReturn(1L);
        when(lockedUser.isEmailVerified()).thenReturn(false);

        when(userRepository.findByIdForUpdate(1L))
                .thenReturn(Optional.of(lockedUser));

        when(tokenRepository
                .findFirstByUser_IdOrderByCreatedAtDesc(1L))
                .thenReturn(Optional.of(latestToken));

        when(latestToken.getCreatedAt())
                .thenReturn(LocalDateTime.now().minusSeconds(30));

        when(properties.resendCooldownSeconds())
                .thenReturn(60L);

        boolean result =
                emailVerificationService.sendVerificationEmail(user);

        assertFalse(result);

        verify(tokenRepository, never()).save(any());
        verify(emailService, never())
                .sendHtmlEmail(anyString(), anyString(), anyString());
    }

    // ==================== verifyEmail() ====================

    /**
     * Trường hợp:
     * Token hợp lệ, chưa sử dụng, chưa bị thu hồi và chưa hết hạn.
     *
     * Kết quả mong đợi:
     * - Email user được xác minh.
     * - Token được đánh dấu đã sử dụng.
     * - Trả về user.
     */
    @Test
    void shouldVerifyEmailSuccessfully() {
        User user = mock(User.class);
        EmailVerificationToken token =
                mock(EmailVerificationToken.class);

        when(tokenService.hashToken("valid-token"))
                .thenReturn("hashed-token");

        when(tokenRepository.findByTokenHash("hashed-token"))
                .thenReturn(Optional.of(token));

        when(token.getUser()).thenReturn(user);
        when(user.getId()).thenReturn(1L);

        when(userRepository.findByIdForUpdate(1L))
                .thenReturn(Optional.of(user));

        when(tokenRepository.findByTokenHashForUpdate("hashed-token"))
                .thenReturn(Optional.of(token));

        when(user.isEmailVerified()).thenReturn(false);
        when(user.getAccountStatus()).thenReturn(AccountStatus.ACTIVE);

        when(token.getExpiresAt())
                .thenReturn(LocalDateTime.now().plusMinutes(10));

        User result =
                emailVerificationService.verifyEmail("valid-token");

        assertSame(user, result);

        verify(user).setEmailVerified(true);
        verify(token).setUsedAt(any(LocalDateTime.class));
    }

    /**
     * Trường hợp:
     * Token xác minh bị thiếu hoặc chỉ chứa khoảng trắng.
     *
     * Kết quả mong đợi:
     * - Ném BusinessException.
     * - Không truy vấn token trong database.
     */
    @Test
    void shouldRejectBlankVerificationToken() {
        assertThrows(
                BusinessException.class,
                () -> emailVerificationService.verifyEmail("  ")
        );

        verifyNoInteractions(tokenRepository, userRepository, tokenService);
    }

    /**
     * Trường hợp:
     * Token không tồn tại trong database.
     *
     * Kết quả mong đợi:
     * - Ném BusinessException.
     * - Không khóa user.
     */
    @Test
    void shouldRejectUnknownVerificationToken() {
        when(tokenService.hashToken("unknown-token"))
                .thenReturn("unknown-hash");

        when(tokenRepository.findByTokenHash("unknown-hash"))
                .thenReturn(Optional.empty());

        assertThrows(
                BusinessException.class,
                () -> emailVerificationService.verifyEmail("unknown-token")
        );

        verify(userRepository, never()).findByIdForUpdate(anyLong());
    }

    /**
     * Trường hợp:
     * Email của user đã được xác minh trước đó.
     *
     * Kết quả mong đợi:
     * - Ném BusinessException.
     * - Không thay đổi trạng thái token.
     */
    @Test
    void shouldRejectVerificationWhenEmailIsAlreadyVerified() {
        User user = mock(User.class);
        EmailVerificationToken token =
                mock(EmailVerificationToken.class);

        stubVerificationTokenLookup(
                "valid-token",
                "hashed-token",
                user,
                token
        );

        when(user.isEmailVerified()).thenReturn(true);

        assertThrows(
                BusinessException.class,
                () -> emailVerificationService.verifyEmail("valid-token")
        );

        verify(user, never()).setEmailVerified(true);
        verify(token, never()).setUsedAt(any());
    }

    /**
     * Trường hợp:
     * Token xác minh đã hết hạn.
     *
     * Kết quả mong đợi:
     * - Ném BusinessException.
     * - Email không được xác minh.
     * - Token không được đánh dấu đã sử dụng.
     */
    @Test
    void shouldRejectExpiredVerificationToken() {
        User user = mock(User.class);
        EmailVerificationToken token =
                mock(EmailVerificationToken.class);

        stubVerificationTokenLookup(
                "expired-token",
                "expired-hash",
                user,
                token
        );

        when(user.isEmailVerified()).thenReturn(false);

        // Mock mặc định trả null cho usedAt và revokedAt.
        // Chỉ cần cấu hình thời điểm hết hạn.
        when(token.getExpiresAt())
                .thenReturn(LocalDateTime.now().minusMinutes(1));

        assertThrows(
                BusinessException.class,
                () -> emailVerificationService.verifyEmail("expired-token")
        );

        verify(user, never()).setEmailVerified(true);
        verify(token, never()).setUsedAt(any());
    }

    /**
     * Trường hợp:
     * User có tài khoản đang bị vô hiệu hóa.
     *
     * Kết quả mong đợi:
     * - Ném BusinessException.
     * - Email không được xác minh.
     * - Token không được đánh dấu đã sử dụng.
     */
    @Test
    void shouldRejectVerificationWhenAccountIsDisabled() {
        User user = mock(User.class);
        EmailVerificationToken token =
                mock(EmailVerificationToken.class);

        stubVerificationTokenLookup(
                "valid-token",
                "hashed-token",
                user,
                token
        );

        when(user.isEmailVerified()).thenReturn(false);
        when(user.getAccountStatus()).thenReturn(AccountStatus.DISABLED);

        when(token.getExpiresAt())
                .thenReturn(LocalDateTime.now().plusMinutes(10));

        assertThrows(
                BusinessException.class,
                () -> emailVerificationService.verifyEmail("valid-token")
        );

        verify(user, never()).setEmailVerified(true);
        verify(token, never()).setUsedAt(any());
    }

    // ==================== Test Helper ====================

    private void stubVerificationTokenLookup(
            String rawToken,
            String tokenHash,
            User user,
            EmailVerificationToken token
    ) {
        when(tokenService.hashToken(rawToken))
                .thenReturn(tokenHash);

        when(tokenRepository.findByTokenHash(tokenHash))
                .thenReturn(Optional.of(token));

        when(token.getUser()).thenReturn(user);
        when(user.getId()).thenReturn(1L);

        when(userRepository.findByIdForUpdate(1L))
                .thenReturn(Optional.of(user));

        when(tokenRepository.findByTokenHashForUpdate(tokenHash))
                .thenReturn(Optional.of(token));
    }
}
