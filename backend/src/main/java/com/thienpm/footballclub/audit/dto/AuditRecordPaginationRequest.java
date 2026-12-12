package com.thienpm.footballclub.audit.dto;

import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.common.request.PaginationRequest;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Getter
@Setter
public class AuditRecordPaginationRequest extends PaginationRequest {

    @Size(max = 100, message = "Từ khóa tìm kiếm không được vượt quá 100 ký tự.")
    private String keyword;

    private AuditAction action;

    private AuditTargetType targetType;

    private LocalDate fromDate;

    private LocalDate toDate;

    @Positive(message = "ID đối tượng phải là số nguyên dương.")
    private Long targetId;

    public AuditRecordPaginationRequest() {
        setSortBy("occurredAt");
    }

    @AssertTrue(message = "Ngày bắt đầu không được lớn hơn ngày kết thúc.")
    public boolean isDateRangeValid() {
        return fromDate == null
                || toDate == null
                || !fromDate.isAfter(toDate);
    }
}
