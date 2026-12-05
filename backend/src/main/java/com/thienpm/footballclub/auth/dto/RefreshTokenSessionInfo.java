package com.thienpm.footballclub.auth.dto;

public record RefreshTokenSessionInfo(
        Long sessionId,
        Long userId
) {}
