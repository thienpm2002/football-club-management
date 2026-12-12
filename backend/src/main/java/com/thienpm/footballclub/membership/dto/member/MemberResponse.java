package com.thienpm.footballclub.membership.dto.member;

import java.time.LocalDateTime;

public record MemberResponse(
        Long userId,
        String displayName,
        String avatarUrl,
        LocalDateTime joinedAt
) {
}
