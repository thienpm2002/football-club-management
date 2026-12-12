package com.thienpm.footballclub.membership.controller;

import com.thienpm.footballclub.common.response.ApiResponse;
import com.thienpm.footballclub.common.response.PaginatedData;
import com.thienpm.footballclub.common.response.PaginationMetadata;
import com.thienpm.footballclub.membership.dto.member.*;
import com.thienpm.footballclub.membership.service.MembershipService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.Objects;

@RestController
@RequestMapping("/api/v1/memberships")
@Validated
@RequiredArgsConstructor
public class MembershipController {

    private final MembershipService membershipService;

    @PatchMapping("/me/leave")
    public ResponseEntity<ApiResponse<Void>> leaveClub(
            @AuthenticationPrincipal Jwt jwt
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        membershipService.leaveClub(userId);

        return ResponseEntity
                .ok(ApiResponse.success(
                        "Rời CLB thành công.",
                        null
                ));
    }

    @GetMapping("/members")
    public ResponseEntity<ApiResponse<PaginatedData<MemberResponse>>> getMembers(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @ModelAttribute MemberPageRequest request
    ) {

        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        Page<MemberResponse> memberPage = membershipService.getMembers(userId, request);

        PaginationMetadata pagination = new PaginationMetadata(
                memberPage.getNumber(),
                memberPage.getSize(),
                memberPage.getTotalElements(),
                memberPage.getTotalPages(),
                memberPage.hasNext(),
                memberPage.hasPrevious()
        );

        return ResponseEntity.ok(
                ApiResponse.successPage(
                        "Lấy danh sách thành viên CLB thành công.",
                        memberPage.getContent(),
                        pagination
                )
        );
    }

    // ==================== Club Manager ====================

    @GetMapping("/manager/summary")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<ManagerMemberSummaryResponse>> getManagerMemberSummary() {

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Lấy thống kê thành viên CLB thành công.",
                        membershipService.getManagerMemberSummary()
                )
        );
    }

    @PatchMapping("/{membershipId}/remove")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<Void>> removeMember(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID tư cách thành viên phải là số nguyên dương.")
            Long membershipId
    ) {
        Long userId = Long.valueOf(
                Objects.requireNonNull(jwt.getSubject())
        );

        membershipService.removeMember(userId, membershipId);

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Đã đưa thành viên rời khỏi CLB.",
                        null
                )
        );
    }


    @GetMapping("/manager")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<PaginatedData<ManagerMemberResponse>>> getManagerMembers(
            @Valid @ModelAttribute MemberPageRequest request
    ) {

        Page<ManagerMemberResponse> managerMemberPage = membershipService.getManagerMembers(request);

        PaginationMetadata pagination = new PaginationMetadata(
                managerMemberPage.getNumber(),
                managerMemberPage.getSize(),
                managerMemberPage.getTotalElements(),
                managerMemberPage.getTotalPages(),
                managerMemberPage.hasNext(),
                managerMemberPage.hasPrevious()
        );

        return ResponseEntity.ok(
                ApiResponse.successPage(
                        "Lấy danh sách thành viên CLB thành công.",
                        managerMemberPage.getContent(),
                        pagination
                )
        );
    }

    @GetMapping("/{membershipId}")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<ManagerMemberDetailResponse>> getMemberDetails(
            @PathVariable
            @Positive(message = "ID tư cách thành viên phải là số nguyên dương.")
            Long membershipId
    ) {

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Lấy thông tin thành viên thành công.",
                        membershipService.getMemberDetails(membershipId)
                )
        );
    }

    @GetMapping("/history/summary")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<ManagerMemberHistorySummaryResponse>> getManagerMemberHistorySummary() {

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Lấy thống kê thành viên CLB thành công.",
                        membershipService.getManagerMemberHistorySummary()
                )
        );
    }

    @GetMapping("/history")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<PaginatedData<ManagerMemberHistoryResponse>>> getMemberHistory(
            @Valid @ModelAttribute MemberPageRequest request
    ) {

        Page<ManagerMemberHistoryResponse> managerMemberHistoryPage = membershipService.getMemberHistory(request);

        PaginationMetadata pagination = new PaginationMetadata(
                managerMemberHistoryPage.getNumber(),
                managerMemberHistoryPage.getSize(),
                managerMemberHistoryPage.getTotalElements(),
                managerMemberHistoryPage.getTotalPages(),
                managerMemberHistoryPage.hasNext(),
                managerMemberHistoryPage.hasPrevious()
        );

        return ResponseEntity.ok(
                ApiResponse.successPage(
                        "Lấy danh sách thành viên CLB thành công.",
                        managerMemberHistoryPage.getContent(),
                        pagination
                )
        );
    }

}
