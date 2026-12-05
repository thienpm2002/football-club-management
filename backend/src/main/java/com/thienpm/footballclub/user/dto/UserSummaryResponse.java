
package com.thienpm.footballclub.user.dto;

import java.time.LocalDateTime;

public record UserSummaryResponse(
        Long id,
        String email,
        String displayName,
        String avatarUrl,
        String role,
        String phone,
        boolean emailVerified,
        String accountStatus,
        LocalDateTime createdAt
) {
}

