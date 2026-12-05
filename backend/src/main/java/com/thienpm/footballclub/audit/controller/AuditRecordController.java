package com.thienpm.footballclub.audit.controller;

import com.thienpm.footballclub.audit.dto.AuditRecordDetailResponse;
import com.thienpm.footballclub.audit.dto.AuditRecordPaginationRequest;
import com.thienpm.footballclub.audit.dto.AuditRecordResponse;
import com.thienpm.footballclub.audit.service.AuditRecordService;
import com.thienpm.footballclub.common.response.ApiResponse;
import com.thienpm.footballclub.common.response.PaginatedData;
import com.thienpm.footballclub.common.response.PaginationMetadata;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/audit-records")
@Validated
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AuditRecordController {

    private final AuditRecordService auditRecordService;

    @GetMapping
    public ResponseEntity<ApiResponse<PaginatedData<AuditRecordResponse>>> getAuditRecords(
            @Valid @ModelAttribute AuditRecordPaginationRequest request
    ) {
        Page<AuditRecordResponse> auditPage = auditRecordService.getAuditRecords(request);

        PaginationMetadata pagination = new PaginationMetadata(
                auditPage.getNumber(),
                auditPage.getSize(),
                auditPage.getTotalElements(),
                auditPage.getTotalPages(),
                auditPage.hasNext(),
                auditPage.hasPrevious()
        );

        return ResponseEntity.ok(
                ApiResponse.successPage(
                        "Lấy danh sách nhật ký thành công.",
                        auditPage.getContent(),
                        pagination
                )
        );
    }

    @GetMapping("/{auditId}")
    public ResponseEntity<ApiResponse<AuditRecordDetailResponse>> getAuditRecordById(
            @PathVariable
            @Positive(message = "ID nhật ký phải là số nguyên dương.")
            Long auditId
    ) {

        AuditRecordDetailResponse auditRecord = auditRecordService.getAuditRecordById(auditId);

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Lấy thông tin nhật ký thành công.",
                        auditRecord
                )
        );
    }
}
