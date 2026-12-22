package com.thienpm.footballclub.finance.dto.contribution;

import com.thienpm.footballclub.finance.enums.contribution.ContributionStatus;
import com.thienpm.footballclub.finance.enums.contribution.ContributionType;

import java.time.LocalDateTime;

public record ContributionResponse(
        Long id,
        Long campaignId,
        String campaignName,
        ContributionType contributionType,
        Long amount,
        ContributionStatus status,
        String note,
        String cancellationReason,
        LocalDateTime createdAt,
        LocalDateTime confirmedAt
) {
}
