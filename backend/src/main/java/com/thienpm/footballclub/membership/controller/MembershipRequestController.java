package com.thienpm.footballclub.membership.controller;

import com.thienpm.footballclub.common.request.PaginationRequest;
import com.thienpm.footballclub.common.response.ApiResponse;
import com.thienpm.footballclub.common.response.PaginatedData;
import com.thienpm.footballclub.common.response.PaginationMetadata;
import com.thienpm.footballclub.membership.dto.membershipRequest.*;
import com.thienpm.footballclub.membership.service.MembershipRequestService;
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
@RequestMapping("/api/v1/membership-requests")
@Validated
@RequiredArgsConstructor
public class MembershipRequestController {
    private final MembershipRequestService membershipRequestService;

    @PostMapping
    public ResponseEntity<ApiResponse<MembershipRequestResponse>> createMembershipRequest(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CreateMembershipRequest request
    ) {

        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                                "Yêu cầu tham gia CLB đã được gửi thành công.",
                                membershipRequestService.createMembershipRequest(userId, request)
                ));
    }

    @DeleteMapping("/me")
    public ResponseEntity<ApiResponse<Void>> cancelMembershipRequest(
            @AuthenticationPrincipal Jwt jwt
    ) {

        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        membershipRequestService.cancelMembershipRequest(userId);

        return ResponseEntity
                .ok(ApiResponse.success(
                        "Hủy yêu cầu tham gia CLB thành công.",
                        null
                ));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<PaginatedData<MembershipRequestResponse>>> getMyRequestHistory(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @ModelAttribute PaginationRequest request
    ) {

        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        Page<MembershipRequestResponse> historyPage = membershipRequestService.getMyRequestHistory(userId, request);

        PaginationMetadata pagination = new PaginationMetadata(
                historyPage.getNumber(),
                historyPage.getSize(),
                historyPage.getTotalElements(),
                historyPage.getTotalPages(),
                historyPage.hasNext(),
                historyPage.hasPrevious()
        );

        return ResponseEntity.ok(
                ApiResponse.successPage(
                        "Lấy lịch sử yêu cầu tham gia CLB thành công.",
                        historyPage.getContent(),
                        pagination
                )
        );
    }

    // ==================== Club Manager ====================

    @GetMapping("/summary")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<MembershipRequestSummaryResponse>> getMembershipRequestSummary() {

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Thống kê yêu cầu tham gia CLB thành công.",
                        membershipRequestService.getMembershipRequestSummary()
                )
        );
    }

    @GetMapping
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<PaginatedData<ManagerMembershipRequestResponse>>> getMembershipRequests(
            @Valid @ModelAttribute MembershipRequestFilter request
    ) {

        Page<ManagerMembershipRequestResponse> membershipRequestsPage = membershipRequestService.getMembershipRequests(request);

        PaginationMetadata pagination = new PaginationMetadata(
                membershipRequestsPage.getNumber(),
                membershipRequestsPage.getSize(),
                membershipRequestsPage.getTotalElements(),
                membershipRequestsPage.getTotalPages(),
                membershipRequestsPage.hasNext(),
                membershipRequestsPage.hasPrevious()
        );

        return ResponseEntity.ok(
                ApiResponse.successPage(
                        "Lấy danh sách các yêu cầu tham gia CLB thành công.",
                        membershipRequestsPage.getContent(),
                        pagination
                )
        );
    }

    @GetMapping("/{membershipRequestId}")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<ManagerMembershipRequestDetailResponse>> getMembershipRequestDetail(
            @PathVariable
            @Positive(message = "ID yêu cầu tham gia phải là số nguyên dương.")
            Long membershipRequestId
    ) {
        ManagerMembershipRequestDetailResponse response =
                membershipRequestService.getMembershipRequestDetail(membershipRequestId);

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Lấy chi tiết yêu cầu tham gia CLB thành công.",
                        response
                )
        );
    }

    @PatchMapping("/{membershipRequestId}/approve")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<Void>> approveMembershipRequest(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID yêu cầu tham gia phải là số nguyên dương.")
            Long membershipRequestId
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        membershipRequestService.approveMembershipRequest(
                userId,
                membershipRequestId
        );

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Duyệt yêu cầu tham gia CLB thành công.",
                        null
                )
        );
    }

    @PatchMapping("/{membershipRequestId}/reject")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<Void>> rejectMembershipRequest(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID yêu cầu tham gia phải là số nguyên dương.")
            Long membershipRequestId,

            @Valid @RequestBody RejectMembershipRequest request
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        membershipRequestService.rejectMembershipRequest(
                userId,
                membershipRequestId,
                request
        );

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Từ chối yêu cầu tham gia CLB thành công.",
                        null
                )
        );
    }

}
