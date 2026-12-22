package com.thienpm.footballclub.finance.dto.campaign;

import com.thienpm.footballclub.finance.enums.contribution.CampaignContributionStatus;
import com.thienpm.footballclub.finance.enums.payment.PaymentMethod;

import java.time.LocalDateTime;

public record CampaignMemberContributionResponse(
        Long memberId,
        String displayName,
        String avatarUrl,
        Long contributionId,
        Long amount,
        CampaignContributionStatus status,
        Long paymentId,
        PaymentMethod paymentMethod,
        LocalDateTime confirmedAt
) {}
