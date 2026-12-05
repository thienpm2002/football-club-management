package com.thienpm.footballclub.audit.dto;

import com.thienpm.footballclub.common.request.PaginationRequest;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AuditRecordPaginationRequest extends PaginationRequest {
    public AuditRecordPaginationRequest() {
        setSortBy("occurredAt");
    }
}
