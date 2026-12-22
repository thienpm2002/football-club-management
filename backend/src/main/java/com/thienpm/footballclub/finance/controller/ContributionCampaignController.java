package com.thienpm.footballclub.finance.controller;

import com.thienpm.footballclub.common.response.ApiResponse;
import com.thienpm.footballclub.common.response.PaginatedData;
import com.thienpm.footballclub.common.response.PaginationMetadata;
import com.thienpm.footballclub.finance.dto.campaign.*;
import com.thienpm.footballclub.finance.service.ContributionCampaignService;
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
@RequestMapping("/api/v1/contribution-campaigns")
@Validated
@RequiredArgsConstructor
public class ContributionCampaignController {
    private final ContributionCampaignService contributionCampaignService;

    @GetMapping
    public ResponseEntity<ApiResponse<PaginatedData<ContributionCampaignResponse>>> getMemberCampaigns(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @ModelAttribute ContributionCampaignFilterRequest request
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        Page<ContributionCampaignResponse> campaignPage = contributionCampaignService.getMemberCampaigns(userId, request);

        PaginationMetadata pagination = new PaginationMetadata(
                campaignPage.getNumber(),
                campaignPage.getSize(),
                campaignPage.getTotalElements(),
                campaignPage.getTotalPages(),
                campaignPage.hasNext(),
                campaignPage.hasPrevious()
        );

        return ResponseEntity.ok(
                ApiResponse.successPage(
                        "Lấy danh sách chiến dịch đóng góp thành công.",
                        campaignPage.getContent(),
                        pagination
                )
        );
    }

    @GetMapping("/{campaignId}")
    public ResponseEntity<ApiResponse<ContributionCampaignDetailResponse>> getMemberCampaignDetail(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID chiến dịch đóng góp phải là số nguyên dương.")
            Long campaignId
    ) {

        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Lấy thông tin chi tiết chiến dịch đóng góp thành công.",
                        contributionCampaignService.getMemberCampaignDetail(userId, campaignId)
                ));
    }

    @GetMapping("/{campaignId}/members")
    public ResponseEntity<ApiResponse<PaginatedData<CampaignMemberContributionResponse>>> getCampaignMembers(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID chiến dịch đóng góp phải là số nguyên dương.")
            Long campaignId,

            @Valid @ModelAttribute CampaignMemberFilterRequest request
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        Page<CampaignMemberContributionResponse> memberPage =
                contributionCampaignService.getCampaignMembers(
                        userId,
                        campaignId,
                        request
                );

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
                        "Lấy danh sách tình trạng đóng góp thành viên thành công.",
                        memberPage.getContent(),
                        pagination
                )
        );
    }

    // ==================== Club Manager ====================

    @GetMapping("/manager")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<PaginatedData<ContributionCampaignResponse>>> getManagerCampaigns(
            @Valid @ModelAttribute ContributionCampaignFilterRequest request
    ) {

        Page<ContributionCampaignResponse> campaignPage = contributionCampaignService.getManagerCampaigns(request);

        PaginationMetadata pagination = new PaginationMetadata(
                campaignPage.getNumber(),
                campaignPage.getSize(),
                campaignPage.getTotalElements(),
                campaignPage.getTotalPages(),
                campaignPage.hasNext(),
                campaignPage.hasPrevious()
        );

        return ResponseEntity.ok(
                ApiResponse.successPage(
                        "Lấy danh sách chiến dịch đóng góp thành công.",
                        campaignPage.getContent(),
                        pagination
                )
        );
    }

    @GetMapping("/manager/{campaignId}")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<ContributionCampaignDetailResponse>> getManagerCampaignDetail(

            @PathVariable
            @Positive(message = "ID chiến dịch đóng góp phải là số nguyên dương.")
            Long campaignId
    ) {

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Lấy thông tin chi tiết chiến dịch đóng góp thành công.",
                        contributionCampaignService.getManagerCampaignDetail(campaignId)
                ));
    }

    @PostMapping
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<ContributionCampaignResponse>> createContributionCampaign(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CreateContributionCampaignRequest request
    ) {

        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                        "Tạo chiến dịch đóng góp thành công.",
                        contributionCampaignService.createContributionCampaign(userId, request)
                ));
    }


    @PutMapping("/{campaignId}")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<ContributionCampaignResponse>> updateContributionCampaign(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID chiến dịch đóng góp phải là số nguyên dương.")
            Long campaignId,

            @Valid @RequestBody UpdateContributionCampaignRequest request
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Cập nhật chiến dịch đóng góp thành công.",
                        contributionCampaignService.updateContributionCampaign(userId, campaignId, request)
                ));
    }

    @PatchMapping("/{campaignId}/activate")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<Void>> openContributionCampaign(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID chiến dịch đóng góp phải là số nguyên dương.")
            Long campaignId
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        contributionCampaignService.openContributionCampaign(userId, campaignId);

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Mở chiến dịch đóng góp thành công.",
                        null
                ));
    }

    @PatchMapping("/{campaignId}/close")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<Void>> closeContributionCampaign(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID chiến dịch đóng góp phải là số nguyên dương.")
            Long campaignId
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        contributionCampaignService.closeContributionCampaign(userId, campaignId);

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Đóng chiến dịch đóng góp thành công.",
                        null
                ));
    }

    @PatchMapping("/{campaignId}/cancel")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<Void>> cancelContributionCampaign(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID chiến dịch đóng góp phải là số nguyên dương.")
            Long campaignId,

            @Valid @RequestBody CancelContributionCampaignRequest request
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        contributionCampaignService.cancelContributionCampaign(userId, campaignId, request);

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Hủy chiến dịch đóng góp thành công.",
                        null
                ));
    }

}
