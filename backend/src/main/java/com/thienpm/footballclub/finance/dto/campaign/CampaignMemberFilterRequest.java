package com.thienpm.footballclub.finance.dto.campaign;

import com.thienpm.footballclub.common.request.PaginationRequest;
import com.thienpm.footballclub.common.enums.SortDirection;
import com.thienpm.footballclub.finance.enums.contribution.CampaignContributionStatus;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CampaignMemberFilterRequest extends PaginationRequest {

    @Size(max = 100, message = "Từ khóa tìm kiếm không được vượt quá 100 ký tự.")
    private String keyword;

    private CampaignContributionStatus status;

    public CampaignMemberFilterRequest() {
        setSortBy("user.displayName");
        setSortDirection(SortDirection.ASC);
    }
}
