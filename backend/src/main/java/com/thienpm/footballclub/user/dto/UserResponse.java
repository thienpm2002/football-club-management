package com.thienpm.footballclub.user.dto;

public record UserResponse(
        Long id,
        String email,
        String displayName,
        String avatarUrl,
        String role,
        String phone,
        String membershipStatus
) {}
