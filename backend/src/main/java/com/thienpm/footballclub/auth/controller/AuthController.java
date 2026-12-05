package com.thienpm.footballclub.auth.controller;

import com.thienpm.footballclub.auth.dto.*;
import com.thienpm.footballclub.auth.service.AuthService;
import com.thienpm.footballclub.common.cookie.RefreshTokenCookieService;
import com.thienpm.footballclub.common.response.ApiResponse;
import com.thienpm.footballclub.config.properties.JwtProperties;
import com.thienpm.footballclub.config.properties.RefreshTokenProperties;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

import java.util.Objects;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final RefreshTokenCookieService refreshTokenCookieService;
    private final JwtProperties jwtProperties;

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<RegisterResponse>> register(
            @Valid @RequestBody RegisterRequest request
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(authService.register(request));
    }

    @PostMapping("/verify-email")
    public ResponseEntity<ApiResponse<AuthResponse>> verifyEmail(
            @Valid @RequestBody VerifyEmailRequest request,
            HttpServletRequest httpRequest
    ) {
        String userAgent = httpRequest.getHeader("User-Agent");
        String ipAddress = httpRequest.getRemoteAddr();
        String deviceName = resolveDeviceName(userAgent);

        AuthResult result = authService.verifyEmailAndLogin(
                request, deviceName, userAgent, ipAddress
        );

        return buildAuthResponse(
                result,
                "Email đã được xác minh thành công."
        );
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest
    ) {
        String userAgent = httpRequest.getHeader("User-Agent");
        String ipAddress = httpRequest.getRemoteAddr();
        String deviceName = resolveDeviceName(userAgent);

        AuthResult result = authService.login(
                request, deviceName, userAgent, ipAddress
        );

        return buildAuthResponse(
                result,
                "Đăng nhập thành công."
        );
    }

    @PostMapping("/resend-verification")
    public ResponseEntity<ApiResponse<Void>> resendVerificationEmail(
            @Valid @RequestBody ResendVerificationRequest request
    ) {
        return ResponseEntity.ok(
                authService.resendVerificationEmail(request)
        );
    }

    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<RefreshTokenResponse>> refresh(
            @CookieValue(name = "refresh_token", required = false)
            String rawRefreshToken
    ) {
        TokenRefreshResult result =
                authService.refreshAccessToken(rawRefreshToken);

        ResponseCookie refreshCookie =
                refreshTokenCookieService.createRefreshCookie(result.refreshToken());

        RefreshTokenResponse response = new RefreshTokenResponse(
                result.accessToken(),
                "Bearer",
                jwtProperties.accessTokenExpirationMinutes() * 60L
        );

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, refreshCookie.toString())
                .body(ApiResponse.success(
                        "Phiên đăng nhập đã được làm mới.",
                        response
                ));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(
            @CookieValue(name = "refresh_token", required = false)
            String rawRefreshToken
    ) {
        authService.logout(rawRefreshToken);

        ResponseCookie expiredCookie = refreshTokenCookieService.clearRefreshCookie();

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, expiredCookie.toString())
                .body(ApiResponse.success(
                        "Đăng xuất thành công.",
                        null
                ));
    }

    @PostMapping("/logout-all")
    public ResponseEntity<ApiResponse<Void>> logoutAll(
            @AuthenticationPrincipal Jwt jwt
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        authService.logoutAll(userId);

        ResponseCookie expiredCookie = refreshTokenCookieService.clearRefreshCookie();

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, expiredCookie.toString())
                .body(ApiResponse.success(
                        "Đã đăng xuất khỏi tất cả thiết bị.",
                        null
                ));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<ApiResponse<Void>> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest request
    ) {
        authService.forgotPassword(request.email());

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Nếu email đã đăng ký, bạn sẽ nhận được hướng dẫn đặt lại mật khẩu qua email.",
                        null
                )
        );
    }

    @PostMapping("/reset-password")
    public ResponseEntity<ApiResponse<Void>> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request
    ) {
        authService.resetPassword(
                request.token(),
                request.newPassword()
        );

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Đặt lại mật khẩu thành công.",
                        null
                )
        );
    }

    @GetMapping("/csrf")
    public CsrfToken csrf(CsrfToken csrfToken) {
        return csrfToken;
    }

    private ResponseEntity<ApiResponse<AuthResponse>> buildAuthResponse(
            AuthResult result,
            String message
    ) {
        ResponseCookie refreshCookie = refreshTokenCookieService.createRefreshCookie(
                result.refreshToken()
        );

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, refreshCookie.toString())
                .body(ApiResponse.success(
                        message,
                        result.authResponse()
                ));
    }

    private String resolveDeviceName(String userAgent) {
        if (userAgent == null || userAgent.isBlank()) {
            return "Unknown Device";
        }

        if (userAgent.contains("Edg/")) {
            return "Edge";
        }

        if (userAgent.contains("Chrome/")) {
            return "Chrome";
        }

        if (userAgent.contains("Firefox/")) {
            return "Firefox";
        }

        if (userAgent.contains("Safari/")) {
            return "Safari";
        }

        return "Unknown Device";
    }
}

