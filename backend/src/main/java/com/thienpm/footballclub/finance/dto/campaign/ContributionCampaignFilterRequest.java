package com.thienpm.footballclub.finance.dto.campaign;

import com.thienpm.footballclub.common.request.PaginationRequest;
import com.thienpm.footballclub.finance.enums.campaign.CampaignStatus;
import com.thienpm.footballclub.finance.enums.campaign.CampaignType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ContributionCampaignFilterRequest extends PaginationRequest {

    @Size(max = 100, message = "Từ khóa tìm kiếm không được vượt quá 100 ký tự.")
    private String keyword;

    private CampaignStatus status;

    private CampaignType campaignType;

    @Min(value = 1, message = "Năm đóng góp phải lớn hơn hoặc bằng 1.")
    @Max(value = 65535, message = "Năm đóng góp không hợp lệ.")
    private Integer periodYear;

    @Min(value = 1, message = "Tháng đóng góp phải lớn hơn hoặc bằng 1.")
    @Max(value = 12, message = "Tháng đóng góp phải nằm trong khoảng từ 1 đến 12.")
    private Integer periodMonth;
}
