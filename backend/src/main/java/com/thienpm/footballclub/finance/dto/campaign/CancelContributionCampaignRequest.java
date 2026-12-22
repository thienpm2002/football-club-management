package com.thienpm.footballclub.finance.dto.campaign;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CancelContributionCampaignRequest(
        @NotBlank(message = "Lý do hủy đợt đóng góp không được để trống")
        @Size(max = 500, message = "Lý do hủy đợt đóng góp không được vượt quá 500 ký tự")
        String reason
) {
}
