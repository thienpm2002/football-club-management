package com.thienpm.footballclub.finance.dto.campaign;

import com.thienpm.footballclub.finance.enums.campaign.CampaignStatus;
import com.thienpm.footballclub.finance.enums.campaign.CampaignType;

import java.time.LocalDateTime;

public record ContributionCampaignDetailResponse(
        Long id,
        String name,
        String description,
        CampaignType campaignType,
        Integer periodMonth,
        Integer periodYear,
        CampaignStatus status,
        LocalDateTime startAt,
        LocalDateTime endAt,
        CampaignCreatorResponse createdBy,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
