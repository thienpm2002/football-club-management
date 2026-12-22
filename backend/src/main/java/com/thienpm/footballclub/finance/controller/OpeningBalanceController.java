package com.thienpm.footballclub.finance.controller;

import com.thienpm.footballclub.common.response.ApiResponse;
import com.thienpm.footballclub.finance.dto.openingbalance.CancelOpeningBalanceRequest;
import com.thienpm.footballclub.finance.dto.openingbalance.CreateOpeningBalanceRequest;
import com.thienpm.footballclub.finance.dto.openingbalance.OpeningBalanceResponse;
import com.thienpm.footballclub.finance.service.OpeningBalanceService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.Objects;

@RestController
@RequestMapping("/api/v1/finance/opening-balance")
@Validated
@RequiredArgsConstructor
public class OpeningBalanceController {

    private final OpeningBalanceService openingBalanceService;

    @GetMapping
    public ResponseEntity<ApiResponse<OpeningBalanceResponse>> getCurrent(
            @AuthenticationPrincipal Jwt jwt
    ) {
        OpeningBalanceResponse response =
                openingBalanceService.getCurrent(userId(jwt));

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Lấy số dư đầu kỳ thành công.",
                        response
                )
        );
    }

    @PostMapping
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<OpeningBalanceResponse>> create(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CreateOpeningBalanceRequest request
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                        "Tạo số dư đầu kỳ thành công.",
                        openingBalanceService.create(userId(jwt), request)
                ));
    }

    @PatchMapping("/{contributionId}/cancel")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<OpeningBalanceResponse>> cancel(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID số dư đầu kỳ phải lớn hơn 0.")
            Long contributionId,

            @Valid @RequestBody CancelOpeningBalanceRequest request
    ) {
        return ResponseEntity.ok(
                ApiResponse.success(
                        "Hủy số dư đầu kỳ thành công.",
                        openingBalanceService.cancel(
                                userId(jwt),
                                contributionId,
                                request
                        )
                )
        );
    }

    private Long userId(Jwt jwt) {
        return Long.valueOf(Objects.requireNonNull(jwt.getSubject()));
    }
}
