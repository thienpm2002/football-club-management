package com.thienpm.footballclub.auth.dto;

public record RefreshTokenResponse(
        String accessToken,
        String tokenType,
        long expiresIn
) {
}
