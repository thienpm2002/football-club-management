package com.thienpm.footballclub.auth.dto;

public record RefreshTokenRotationResult(
        String refreshToken,
        Long userId,
        Long sessionId,
        String role
) {
}
