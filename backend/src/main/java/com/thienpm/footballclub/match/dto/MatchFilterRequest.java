package com.thienpm.footballclub.match.dto;

import com.thienpm.footballclub.common.enums.SortDirection;
import com.thienpm.footballclub.common.request.PaginationRequest;
import com.thienpm.footballclub.match.enums.MatchStatus;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class MatchFilterRequest extends PaginationRequest {

    @Size(max = 100, message = "Từ khóa tìm kiếm không được vượt quá 100 ký tự.")
    private String keyword;

    private MatchStatus status;

    public MatchFilterRequest() {
        setSortBy("startAt");
        setSortDirection(SortDirection.ASC);
    }
}
