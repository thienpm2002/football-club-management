package com.thienpm.footballclub.finance.controller;

import com.thienpm.footballclub.common.response.ApiResponse;
import com.thienpm.footballclub.common.response.PaginatedData;
import com.thienpm.footballclub.common.response.PaginationMetadata;
import com.thienpm.footballclub.finance.dto.expense.*;
import com.thienpm.footballclub.finance.service.ExpenseService;
import com.thienpm.footballclub.storage.UploadTicket;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.Objects;

@RestController
@RequestMapping("/api/v1/expenses")
@Validated
@RequiredArgsConstructor
public class ExpenseController {

    private final ExpenseService expenseService;

    @GetMapping
    public ResponseEntity<ApiResponse<PaginatedData<ExpenseResponse>>> getExpenses(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @ModelAttribute ExpenseFilterRequest request
    ) {
        Long userId = userId(jwt);

        Page<ExpenseResponse> page = expenseService.getExpenses(userId, request);

        PaginationMetadata pagination = new PaginationMetadata(
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages(),
                page.hasNext(),
                page.hasPrevious()
        );

        return ResponseEntity.ok(
                ApiResponse.successPage(
                        "Lấy danh sách khoản chi thành công.",
                        page.getContent(),
                        pagination
                )
        );
    }

    @PostMapping
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<ExpenseDetailResponse>> createExpense(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CreateExpenseRequest request
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                        "Tạo khoản chi thành công.",
                        expenseService.createExpense(userId(jwt), request)
                ));
    }

    @GetMapping("/{expenseId}")
    public ResponseEntity<ApiResponse<ExpenseDetailResponse>> getExpenseDetail(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID khoản chi phải lớn hơn 0.")
            Long expenseId
    ) {
        return ResponseEntity.ok(
                ApiResponse.success(
                        "Lấy chi tiết khoản chi thành công.",
                        expenseService.getExpenseDetail(userId(jwt), expenseId)
                )
        );
    }

    @PatchMapping("/{expenseId}")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<ExpenseDetailResponse>> updateExpense(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID khoản chi phải lớn hơn 0.")
            Long expenseId,

            @Valid @RequestBody UpdateExpenseRequest request
    ) {
        return ResponseEntity.ok(
                ApiResponse.success(
                        "Cập nhật khoản chi thành công.",
                        expenseService.updateExpense(userId(jwt), expenseId, request)
                )
        );
    }

    @PostMapping("/{expenseId}/evidence/upload-tickets")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<UploadTicket>> createEvidenceUploadTicket(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID khoản chi phải lớn hơn 0.")
            Long expenseId,

            @Valid @RequestBody CreateEvidenceUploadTicketRequest request
    ) {
        return ResponseEntity.ok(
                ApiResponse.success(
                        "Tạo phiên upload chứng từ thành công.",
                        expenseService.createEvidenceUploadTicket(
                                userId(jwt), expenseId, request
                        )
                )
        );
    }

    @PostMapping("/{expenseId}/evidence")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<ExpenseEvidenceResponse>> addEvidence(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID khoản chi phải lớn hơn 0.")
            Long expenseId,

            @Valid @RequestBody AddExpenseEvidenceRequest request
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                        "Thêm chứng từ thành công.",
                        expenseService.addEvidence(userId(jwt), expenseId, request)
                ));
    }

    @DeleteMapping("/{expenseId}/evidence/{evidenceId}")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<Void>> removeEvidence(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID khoản chi phải lớn hơn 0.")
            Long expenseId,

            @PathVariable
            @Positive(message = "ID chứng từ phải lớn hơn 0.")
            Long evidenceId
    ) {
        expenseService.removeEvidence(userId(jwt), expenseId, evidenceId);

        return ResponseEntity.ok(
                ApiResponse.success("Gỡ chứng từ thành công.", null)
        );
    }

    private Long userId(Jwt jwt) {
        return Long.valueOf(Objects.requireNonNull(jwt.getSubject()));
    }
}
