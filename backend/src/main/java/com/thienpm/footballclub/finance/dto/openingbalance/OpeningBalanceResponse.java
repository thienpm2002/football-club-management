package com.thienpm.footballclub.finance.dto.openingbalance;

import com.thienpm.footballclub.finance.enums.contribution.ContributionStatus;

import java.time.LocalDateTime;

public record OpeningBalanceResponse(
        Long id,
        Long amount,
        String note,
        ContributionStatus status,
        String cancellationReason,
        String createdByName,
        LocalDateTime createdAt,
        LocalDateTime confirmedAt
) {
}
