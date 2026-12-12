package com.thienpm.footballclub.membership.dto.member;

public record ManagerMemberHistorySummaryResponse(
        long totalLeftMembers,
        long leftLast30Days,
        long leftLast7Days
) {
}
