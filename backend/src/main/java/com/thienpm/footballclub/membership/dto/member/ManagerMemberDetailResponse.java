package com.thienpm.footballclub.membership.dto.member;

import com.thienpm.footballclub.membership.dto.common.ReviewerResponse;
import com.thienpm.footballclub.membership.enums.MembershipStatus;

import java.time.LocalDateTime;

public record ManagerMemberDetailResponse(
        Long membershipId,
        Long userId,
        String displayName,
        String avatarUrl,
        String email,
        String phone,
        MembershipStatus status,
        LocalDateTime joinedAt,
        LocalDateTime leftAt,
        ReviewerResponse approvedBy
) {
}
