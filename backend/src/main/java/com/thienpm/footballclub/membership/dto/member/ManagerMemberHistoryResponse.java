package com.thienpm.footballclub.membership.dto.member;

import java.time.LocalDateTime;

public record ManagerMemberHistoryResponse(
        Long membershipId,
        Long userId,
        String displayName,
        String avatarUrl,
        String email,
        String phone,
        LocalDateTime joinedAt,
        LocalDateTime leftAt
) {}
