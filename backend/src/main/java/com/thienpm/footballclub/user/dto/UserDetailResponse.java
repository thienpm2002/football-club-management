package com.thienpm.footballclub.user.dto;

import java.time.LocalDateTime;

public record UserDetailResponse(
        Long id,
        String email,
        String displayName,
        String avatarUrl,
        String role,
        String phone,
        boolean emailVerified,
        String accountStatus,
        String membershipStatus,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
