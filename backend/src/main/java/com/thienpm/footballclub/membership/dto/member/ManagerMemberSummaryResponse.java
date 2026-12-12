package com.thienpm.footballclub.membership.dto.member;

public record ManagerMemberSummaryResponse(
        long totalActiveMembers,
        long   joinedLast30Days,
        long joinedLast7Days
) {
}
