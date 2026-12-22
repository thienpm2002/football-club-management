package com.thienpm.footballclub.finance.dto.summary;

import java.time.LocalDateTime;

public record FinanceSummaryResponse(
        long openingBalance,
        long contributionIncome,
        long totalIncome,
        long totalExpense,
        long currentBalance,
        long confirmedContributionCount,
        long expenseCount,
        LocalDateTime calculatedAt
) {
}
