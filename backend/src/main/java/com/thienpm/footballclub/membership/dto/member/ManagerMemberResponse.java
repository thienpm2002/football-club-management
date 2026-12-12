package com.thienpm.footballclub.membership.dto.member;

import java.time.LocalDateTime;

public record ManagerMemberResponse(
        Long membershipId,
        Long userId,
        String displayName,
        String avatarUrl,
        String email,
        String phone,
        LocalDateTime joinedAt
) {
}
