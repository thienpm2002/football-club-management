package com.thienpm.footballclub.auth.dto;

import com.thienpm.footballclub.user.dto.UserResponse;

public record AuthResponse(
        String accessToken,
        String tokenType,
        long expiresIn,
        UserResponse user
) {}
