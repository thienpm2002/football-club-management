package com.thienpm.footballclub.auth.dto;

public record AuthResult(
        AuthResponse authResponse,
        String refreshToken
) {}
