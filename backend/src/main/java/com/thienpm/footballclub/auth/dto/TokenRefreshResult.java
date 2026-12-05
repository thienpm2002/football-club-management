package com.thienpm.footballclub.auth.dto;

public record TokenRefreshResult(
        String accessToken,
        String refreshToken
) {}
