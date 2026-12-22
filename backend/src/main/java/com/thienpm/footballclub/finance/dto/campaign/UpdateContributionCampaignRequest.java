package com.thienpm.footballclub.finance.dto.campaign;

import com.thienpm.footballclub.finance.enums.campaign.CampaignType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public record UpdateContributionCampaignRequest(

        @NotBlank(message = "Tên đợt đóng quỹ không được để trống")
        @Size(max = 150, message = "Tên đợt đóng quỹ không được vượt quá 150 ký tự")
        String name,

        @Size(max = 5000, message = "Mô tả không được vượt quá 5000 ký tự")
        String description,

        @NotNull(message = "Loại đợt đóng quỹ không được để trống")
        CampaignType campaignType,

        @Min(value = 1, message = "Tháng phải từ 1 đến 12")
        @Max(value = 12, message = "Tháng phải từ 1 đến 12")
        Integer periodMonth,

        @Min(value = 1, message = "Năm không hợp lệ")
        @Max(value = 65535, message = "Năm không hợp lệ")
        Integer periodYear,

        @NotNull(message = "Thời gian bắt đầu không được để trống")
        LocalDateTime startAt,

        LocalDateTime endAt
) {
}
