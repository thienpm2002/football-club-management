package com.thienpm.footballclub.finance.dto.contribution;

import com.thienpm.footballclub.common.request.PaginationRequest;
import com.thienpm.footballclub.finance.enums.contribution.ContributionStatus;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class ContributionFilterRequest extends PaginationRequest {

    @Size(max = 100, message = "Từ khóa tìm kiếm không được vượt quá 100 ký tự.")
    private String keyword;

    private ContributionStatus status;
}
