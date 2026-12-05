package com.thienpm.footballclub.common.request;

import com.thienpm.footballclub.common.enums.SortDirection;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class PaginationRequest {

    @Min(value = 0, message = "Page phải lớn hơn hoặc bằng 0.")
    private int page = 0;

    @Min(value = 1, message = "Size phải lớn hơn 0.")
    @Max(value = 100, message = "Size không được vượt quá 100.")
    private int size = 10;

    private String sortBy = "createdAt";

    private SortDirection sortDirection = SortDirection.DESC;
}
