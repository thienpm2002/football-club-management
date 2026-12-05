
package com.thienpm.footballclub.auth.service;

import com.thienpm.footballclub.auth.entity.PasswordResetToken;
import com.thienpm.footballclub.auth.repository.PasswordResetTokenRepository;
import com.thienpm.footballclub.common.email.EmailService;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.common.token.TokenService;
import com.thienpm.footballclub.config.properties.PasswordResetProperties;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.enums.AccountStatus;
import com.thienpm.footballclub.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PasswordResetServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordResetTokenRepository tokenRepository;

    @Mock
    private EmailService emailService;

    @Mock
    private PasswordResetProperties properties;

    @Mock
    private TokenService tokenService;

    @InjectMocks
    private PasswordResetService passwordResetService;

    private User user;

    @BeforeEach
    void setUp() {
        // Tạo user mock, không stub sẵn các getter để tránh stub dư.
        user = mock(User.class);
    }

    // ==================== SEND PASSWORD RESET EMAIL ====================

    @Test
    @DisplayName("Gửi email reset password thành công")
    void shouldSendPasswordResetEmailSuccessfully() {
        // User ACTIVE, đã xác minh email và chưa có token reset gần nhất.
        // Service phải tạo token, lưu token và gửi email.
        when(user.getId()).thenReturn(1L);

        User lockedUser = mock(User.class);

        when(lockedUser.getId()).thenReturn(1L);
        when(lockedUser.getEmail()).thenReturn("test@example.com");
        when(lockedUser.isEmailVerified()).thenReturn(true);
        when(lockedUser.getAccountStatus()).thenReturn(AccountStatus.ACTIVE);

        when(userRepository.findByIdForUpdate(1L))
                .thenReturn(Optional.of(lockedUser));

        when(tokenRepository.findTopByUser_IdOrderByCreatedAtDesc(1L))
                .thenReturn(Optional.empty());

        when(tokenService.generateRawToken()).thenReturn("raw-token");
        when(tokenService.hashToken("raw-token")).thenReturn("hashed-token");

        when(properties.expirationMinutes()).thenReturn(30L);
        when(properties.resetUrl())
                .thenReturn("http://localhost:5173/reset-password");

        when(tokenRepository.save(any(PasswordResetToken.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        boolean result = passwordResetService.sendPasswordResetEmail(user);

        assertTrue(result);

        verify(userRepository).findByIdForUpdate(1L);

        verify(tokenRepository).revokeAllUnusedTokensByUserId(
                eq(1L),
                any(LocalDateTime.class)
        );

        verify(tokenRepository).save(any(PasswordResetToken.class));

        verify(emailService).sendHtmlEmail(
                eq("test@example.com"),
                eq("CLB Bóng Đá Phú Mỹ - Đặt lại mật khẩu"),
                anyString()
        );
    }

    @Test
    @DisplayName("Từ chối gửi email khi user null")
    void shouldRejectSendingEmailWhenUserIsNull() {
        // User null không thể được sử dụng để gửi email reset password.
        assertThrows(
                IllegalArgumentException.class,
                () -> passwordResetService.sendPasswordResetEmail(null)
        );

        verifyNoInteractions(userRepository, tokenRepository, emailService);
    }

    @Test
    @DisplayName("Từ chối gửi email khi user chưa được persist")
    void shouldRejectSendingEmailWhenUserIsNotPersisted() {
        // User chưa có ID trong database thì không được gửi email reset password.
        when(user.getId()).thenReturn(null);

        assertThrows(
                IllegalArgumentException.class,
                () -> passwordResetService.sendPasswordResetEmail(user)
        );

        verifyNoInteractions(userRepository, tokenRepository, emailService);
    }

    @Test
    @DisplayName("Báo lỗi khi user không tồn tại")
    void shouldThrowExceptionWhenUserDoesNotExist() {
        // User không tồn tại trong database thì phải báo lỗi.
        when(user.getId()).thenReturn(1L);

        when(userRepository.findByIdForUpdate(1L))
                .thenReturn(Optional.empty());

        assertThrows(
                BusinessException.class,
                () -> passwordResetService.sendPasswordResetEmail(user)
        );

        verifyNoInteractions(emailService);
    }

    @Test
    @DisplayName("Không gửi email khi tài khoản chưa xác minh")
    void shouldNotSendEmailWhenEmailIsNotVerified() {
        // Tài khoản chưa xác minh email thì không được yêu cầu reset password.
        when(user.getId()).thenReturn(1L);

        User lockedUser = mock(User.class);

        when(lockedUser.isEmailVerified()).thenReturn(false);

        when(userRepository.findByIdForUpdate(1L))
                .thenReturn(Optional.of(lockedUser));

        boolean result = passwordResetService.sendPasswordResetEmail(user);

        assertFalse(result);

        verifyNoInteractions(tokenRepository, emailService, tokenService);
    }

    @Test
    @DisplayName("Không gửi email khi tài khoản không ACTIVE")
    void shouldNotSendEmailWhenAccountIsNotActive() {
        // Tài khoản bị vô hiệu hóa thì không được gửi email reset password.
        when(user.getId()).thenReturn(1L);

        User lockedUser = mock(User.class);

        when(lockedUser.isEmailVerified()).thenReturn(true);
        when(lockedUser.getAccountStatus()).thenReturn(AccountStatus.DISABLED);

        when(userRepository.findByIdForUpdate(1L))
                .thenReturn(Optional.of(lockedUser));

        boolean result = passwordResetService.sendPasswordResetEmail(user);

        assertFalse(result);

        verifyNoInteractions(tokenRepository, emailService, tokenService);
    }

    @Test
    @DisplayName("Không gửi email khi đang trong cooldown")
    void shouldNotSendEmailDuringCooldown() {
        // Token gần nhất vẫn nằm trong thời gian cooldown nên không gửi email mới.
        when(user.getId()).thenReturn(1L);

        User lockedUser = mock(User.class);

        when(lockedUser.getId()).thenReturn(1L);
        when(lockedUser.isEmailVerified()).thenReturn(true);
        when(lockedUser.getAccountStatus()).thenReturn(AccountStatus.ACTIVE);

        when(userRepository.findByIdForUpdate(1L))
                .thenReturn(Optional.of(lockedUser));

        PasswordResetToken latestToken = mock(PasswordResetToken.class);

        when(tokenRepository.findTopByUser_IdOrderByCreatedAtDesc(1L))
                .thenReturn(Optional.of(latestToken));

        when(latestToken.getCreatedAt())
                .thenReturn(LocalDateTime.now());

        when(properties.resendCooldownSeconds()).thenReturn(300L);

        boolean result = passwordResetService.sendPasswordResetEmail(user);

        assertFalse(result);

        verify(tokenRepository, never())
                .revokeAllUnusedTokensByUserId(any(), any());

        verify(tokenRepository, never())
                .save(any(PasswordResetToken.class));

        verifyNoInteractions(emailService, tokenService);
    }

    // ==================== VALIDATE AND CONSUME TOKEN ====================

    @Test
    @DisplayName("Từ chối token null hoặc rỗng")
    void shouldRejectBlankToken() {
        // Token null hoặc rỗng phải bị từ chối ngay lập tức.
        assertThrows(
                BusinessException.class,
                () -> passwordResetService.validateAndConsumeToken(null)
        );

        assertThrows(
                BusinessException.class,
                () -> passwordResetService.validateAndConsumeToken(" ")
        );

        verifyNoInteractions(tokenService, tokenRepository, userRepository);
    }

    @Test
    @DisplayName("Từ chối token không tồn tại")
    void shouldRejectUnknownToken() {
        // Hash token không tìm thấy trong database thì phải báo token không hợp lệ.
        when(tokenService.hashToken("unknown-token"))
                .thenReturn("hashed-token");

        when(tokenRepository.findByTokenHash("hashed-token"))
                .thenReturn(Optional.empty());

        assertThrows(
                BusinessException.class,
                () -> passwordResetService.validateAndConsumeToken("unknown-token")
        );

        verifyNoInteractions(userRepository);
    }

    @Test
    @DisplayName("Từ chối token đã được sử dụng")
    void shouldRejectAlreadyUsedToken() {
        // Token đã có usedAt thì không được sử dụng lại.
        PasswordResetToken token = stubTokenLookup("raw-token");

        when(token.getUsedAt()).thenReturn(LocalDateTime.now());

        assertThrows(
                BusinessException.class,
                () -> passwordResetService.validateAndConsumeToken("raw-token")
        );

        verify(token, never()).setUsedAt(any(LocalDateTime.class));
    }

    @Test
    @DisplayName("Từ chối token đã bị thu hồi")
    void shouldRejectRevokedToken() {
        // Token đã có revokedAt thì không được sử dụng để reset password.
        PasswordResetToken token = stubTokenLookup("raw-token");

        when(token.getRevokedAt()).thenReturn(LocalDateTime.now());

        assertThrows(
                BusinessException.class,
                () -> passwordResetService.validateAndConsumeToken("raw-token")
        );

        verify(token, never()).setUsedAt(any(LocalDateTime.class));
    }

    @Test
    @DisplayName("Từ chối token đã hết hạn")
    void shouldRejectExpiredToken() {
        // Token có thời điểm hết hạn ở quá khứ thì phải báo token hết hạn.
        PasswordResetToken token = stubTokenLookup("raw-token");

        when(token.getExpiresAt())
                .thenReturn(LocalDateTime.now().minusMinutes(1));

        assertThrows(
                BusinessException.class,
                () -> passwordResetService.validateAndConsumeToken("raw-token")
        );

        verify(token, never()).setUsedAt(any(LocalDateTime.class));
    }

    @Test
    @DisplayName("Từ chối token không thuộc user đang được khóa")
    void shouldRejectTokenBelongingToDifferentUser() {
        // Token ban đầu thuộc user 1, nhưng token được khóa lại thuộc user 2.
        // Service phải phát hiện hai user ID không khớp.
        User tokenUser = mock(User.class);

        when(user.getId()).thenReturn(1L);
        when(tokenUser.getId()).thenReturn(2L);

        PasswordResetToken initialToken = mock(PasswordResetToken.class);
        PasswordResetToken lockedToken = mock(PasswordResetToken.class);

        when(initialToken.getUser()).thenReturn(user);
        when(lockedToken.getUser()).thenReturn(tokenUser);

        when(tokenService.hashToken("raw-token"))
                .thenReturn("hashed-token");

        when(tokenRepository.findByTokenHash("hashed-token"))
                .thenReturn(Optional.of(initialToken));

        // Service khóa user theo ID lấy từ token ban đầu.
        when(userRepository.findByIdForUpdate(1L))
                .thenReturn(Optional.of(user));

        // Token sau khi khóa được trả về với user ID khác.
        when(tokenRepository.findByTokenHashForUpdate("hashed-token"))
                .thenReturn(Optional.of(lockedToken));

        assertThrows(
                BusinessException.class,
                () -> passwordResetService.validateAndConsumeToken("raw-token")
        );

        verify(lockedToken, never()).setUsedAt(any(LocalDateTime.class));
    }

    @Test
    @DisplayName("Từ chối token khi email user chưa xác minh")
    void shouldRejectTokenWhenUserEmailIsNotVerified() {
        // User chưa xác minh email thì không được reset password.
        PasswordResetToken token = stubTokenLookup("raw-token");

        when(token.getExpiresAt())
                .thenReturn(LocalDateTime.now().plusMinutes(10));

        when(user.isEmailVerified()).thenReturn(false);

        assertThrows(
                BusinessException.class,
                () -> passwordResetService.validateAndConsumeToken("raw-token")
        );

        verify(token, never()).setUsedAt(any(LocalDateTime.class));
    }

    @Test
    @DisplayName("Từ chối token khi tài khoản không ACTIVE")
    void shouldRejectTokenWhenAccountIsNotActive() {
        // User có email đã xác minh nhưng tài khoản không ACTIVE thì bị từ chối.
        PasswordResetToken token = stubTokenLookup("raw-token");

        when(token.getExpiresAt())
                .thenReturn(LocalDateTime.now().plusMinutes(10));

        when(user.isEmailVerified()).thenReturn(true);
        when(user.getAccountStatus()).thenReturn(AccountStatus.DISABLED);

        assertThrows(
                BusinessException.class,
                () -> passwordResetService.validateAndConsumeToken("raw-token")
        );

        verify(token, never()).setUsedAt(any(LocalDateTime.class));
    }

    @Test
    @DisplayName("Validate và consume token thành công")
    void shouldValidateAndConsumeTokenSuccessfully() {
        // Token hợp lệ và user ACTIVE thì trả về user, đồng thời đánh dấu token đã sử dụng.
        PasswordResetToken token = stubTokenLookup("raw-token");

        when(token.getExpiresAt())
                .thenReturn(LocalDateTime.now().plusMinutes(10));

        when(user.isEmailVerified()).thenReturn(true);
        when(user.getAccountStatus()).thenReturn(AccountStatus.ACTIVE);

        User result = passwordResetService.validateAndConsumeToken("raw-token");

        assertSame(user, result);

        verify(token).setUsedAt(any(LocalDateTime.class));
    }

    // ==================== TEST HELPERS ====================

    private PasswordResetToken stubTokenLookup(String rawToken) {
        // Setup token hợp lệ về mặt tra cứu và user sở hữu token.
        PasswordResetToken token = mock(PasswordResetToken.class);

        when(user.getId()).thenReturn(1L);

        when(tokenService.hashToken(rawToken))
                .thenReturn("hashed-token");

        when(tokenRepository.findByTokenHash("hashed-token"))
                .thenReturn(Optional.of(token));

        when(token.getUser()).thenReturn(user);

        when(userRepository.findByIdForUpdate(1L))
                .thenReturn(Optional.of(user));

        when(tokenRepository.findByTokenHashForUpdate("hashed-token"))
                .thenReturn(Optional.of(token));

        return token;
    }
}