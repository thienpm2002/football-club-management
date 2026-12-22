package com.thienpm.footballclub.finance.controller;

import com.thienpm.footballclub.common.response.ApiResponse;
import com.thienpm.footballclub.common.response.PaginatedData;
import com.thienpm.footballclub.common.response.PaginationMetadata;
import com.thienpm.footballclub.finance.dto.contribution.*;
import com.thienpm.footballclub.finance.service.ContributionService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.Objects;

@RestController
@RequestMapping("/api/v1/contributions")
@Validated
@RequiredArgsConstructor
public class ContributionController {

    private final ContributionService contributionService;

    @PostMapping
    public ResponseEntity<ApiResponse<ContributionResponse>> createContribution(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CreateContributionRequest request
    ) {

        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                        "Tạo đóng góp thành công.",
                        contributionService.createContribution(userId, request)
                ));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<PaginatedData<ContributionResponse>>> getContributions(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @ModelAttribute ContributionFilterRequest request
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        Page<ContributionResponse> contributionPage = contributionService.getContributions(userId, request);

        PaginationMetadata pagination = new PaginationMetadata(
                contributionPage.getNumber(),
                contributionPage.getSize(),
                contributionPage.getTotalElements(),
                contributionPage.getTotalPages(),
                contributionPage.hasNext(),
                contributionPage.hasPrevious()
        );

        return ResponseEntity.ok(
                ApiResponse.successPage(
                        "Lấy danh sách đóng góp thành công.",
                        contributionPage.getContent(),
                        pagination
                )
        );
    }

    @GetMapping("/{contributionId}")
    public ResponseEntity<ApiResponse<ContributionResponse>> getContributionDetail(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID khoản đóng góp phải là số nguyên dương.")
            Long contributionId
    ) {

        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        return ResponseEntity
                .ok(ApiResponse.success(
                        "Lấy khoản đóng góp thành công.",
                        contributionService.getContributionDetail(userId, contributionId)
                ));
    }

    @PutMapping("/{contributionId}")
    public ResponseEntity<ApiResponse<ContributionResponse>> updateContribution(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID khoản đóng góp phải lớn hơn 0.")
            Long contributionId,

            @Valid
            @RequestBody
            UpdateContributionRequest request
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Cập nhật khoản đóng góp thành công.",
                        contributionService.updateContribution(
                                userId,
                                contributionId,
                                request
                        )
                )
        );
    }

    @PostMapping("/{contributionId}/reopen")
    public ResponseEntity<ApiResponse<Void>> reOpenContribution(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID khoản đóng góp phải lớn hơn 0.")
            Long contributionId
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        contributionService.reOpenContribution(userId, contributionId);

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Mở lại khoản đóng góp thành công.",
                        null)
        );
    }

    @PostMapping("/{contributionId}/cancel")
    public ResponseEntity<ApiResponse<Void>> cancelContribution(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID khoản đóng góp phải lớn hơn 0.")
            Long contributionId,

            @Valid
            @RequestBody
            CancelContributionRequest request
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        contributionService.cancelContribution(
                userId,
                contributionId,
                request
        );

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Hủy khoản đóng góp thành công.",
                        null)
        );
    }
}
