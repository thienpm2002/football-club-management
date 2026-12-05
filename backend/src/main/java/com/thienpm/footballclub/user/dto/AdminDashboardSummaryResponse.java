package com.thienpm.footballclub.user.dto;

public record AdminDashboardSummaryResponse(
        long totalUsers,
        long activeUsers,
        long restrictedUsers
) {
}
