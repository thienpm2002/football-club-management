package com.thienpm.footballclub.event.dto;

import com.thienpm.footballclub.common.enums.SortDirection;
import com.thienpm.footballclub.common.request.PaginationRequest;
import com.thienpm.footballclub.event.enums.EventStatus;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Getter
@Setter
public class EventFilterRequest extends PaginationRequest {

    @Size(max = 100, message = "Từ khóa tìm kiếm không được vượt quá 100 ký tự.")
    private String keyword;

    private EventStatus status;

    /** Lọc theo ngày bắt đầu sự kiện (bao gồm). */
    private LocalDate fromDate;

    private LocalDate toDate;

    public EventFilterRequest() {
        setSortBy("startAt");
        setSortDirection(SortDirection.DESC);
    }

    @AssertTrue(message = "Ngày bắt đầu không được lớn hơn ngày kết thúc.")
    public boolean isDateRangeValid() {
        return fromDate == null
                || toDate == null
                || !fromDate.isAfter(toDate);
    }
}
