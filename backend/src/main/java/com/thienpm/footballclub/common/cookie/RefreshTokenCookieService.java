package com.thienpm.footballclub.common.cookie;

import com.thienpm.footballclub.config.properties.RefreshTokenProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class RefreshTokenCookieService {

    private final RefreshTokenProperties refreshTokenProperties;

    public ResponseCookie createRefreshCookie(String refreshToken) {
        return buildCookie(refreshToken, refreshTokenProperties.expirationDays() * 24 * 60 * 60);
    }

    public ResponseCookie clearRefreshCookie() {
        return buildCookie("", 0);
    }

    private ResponseCookie buildCookie(String value, long maxAge) {
        return ResponseCookie
                .from("refresh_token", value)
                .httpOnly(true)
                .secure(refreshTokenProperties.cookieSecure())
                .sameSite(refreshTokenProperties.cookieSameSite())
                .path(refreshTokenProperties.cookiePath())
                .maxAge(maxAge)
                .build();
    }
}
