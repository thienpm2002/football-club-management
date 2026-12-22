package com.thienpm.footballclub.finance.controller;

import com.thienpm.footballclub.common.response.ApiResponse;
import com.thienpm.footballclub.finance.dto.summary.FinanceSummaryResponse;
import com.thienpm.footballclub.finance.service.FinanceSummaryService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Objects;

@RestController
@RequestMapping("/api/v1/finance")
@RequiredArgsConstructor
public class FinanceSummaryController {

    private final FinanceSummaryService financeSummaryService;

    @GetMapping("/summary")
    public ResponseEntity<ApiResponse<FinanceSummaryResponse>> getSummary(
            @AuthenticationPrincipal Jwt jwt
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Lấy tổng quan quỹ CLB thành công.",
                        financeSummaryService.getSummary(userId)
                )
        );
    }
}
