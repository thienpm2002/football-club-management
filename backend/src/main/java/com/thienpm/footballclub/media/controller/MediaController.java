package com.thienpm.footballclub.media.controller;

import com.thienpm.footballclub.common.response.ApiResponse;
import com.thienpm.footballclub.common.response.PaginatedData;
import com.thienpm.footballclub.common.response.PaginationMetadata;
import com.thienpm.footballclub.media.dto.*;
import com.thienpm.footballclub.media.service.MediaService;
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
@RequestMapping("/api/v1/media")
@Validated
@RequiredArgsConstructor
public class MediaController {

    private final MediaService mediaService;

    // ==================== Public (có thể kèm token để xem media PRIVATE) ====================

    @GetMapping
    public ResponseEntity<ApiResponse<PaginatedData<MediaResponse>>> getMediaList(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @ModelAttribute MediaFilterRequest request
    ) {
        return ResponseEntity.ok(
                page("Lấy danh sách media thành công.",
                        mediaService.getMediaList(userIdOrNull(jwt), request))
        );
    }

    @GetMapping("/home-hero")
    public ResponseEntity<ApiResponse<HomeHeroResponse>> getHomeHero() {
        return ResponseEntity.ok(
                ApiResponse.success("Lấy ảnh trang chủ thành công.", mediaService.getHomeHero())
        );
    }

    @GetMapping("/{mediaId}")
    public ResponseEntity<ApiResponse<MediaResponse>> getMedia(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID media phải là số nguyên dương.")
            Long mediaId
    ) {
        return ResponseEntity.ok(
                ApiResponse.success(
                        "Lấy thông tin chi tiết media thành công.",
                        mediaService.getMedia(userIdOrNull(jwt), mediaId)
                )
        );
    }

    @GetMapping("/{mediaId}/access-url")
    public ResponseEntity<ApiResponse<MediaAccessUrlResponse>> getAccessUrl(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID media phải là số nguyên dương.")
            Long mediaId
    ) {
        return ResponseEntity.ok(
                ApiResponse.success(
                        "Lấy URL truy cập media thành công.",
                        mediaService.getAccessUrl(userIdOrNull(jwt), mediaId)
                )
        );
    }

    // ==================== manager ====================

    @PostMapping("/upload-url")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<MediaUploadTicketResponse>> createUploadTicket(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CreateMediaUploadRequest request
    ) {
        return ResponseEntity.ok(
                ApiResponse.success(
                        "Tạo phiên upload media thành công.",
                        mediaService.createUploadTicket(userId(jwt), request)
                )
        );
    }

    @PostMapping("/{mediaId}/complete")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<MediaResponse>> completeUpload(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID media phải là số nguyên dương.")
            Long mediaId
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                        "Upload media thành công.",
                        mediaService.completeUpload(userId(jwt), mediaId)
                ));
    }

    @PatchMapping("/{mediaId}")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<MediaResponse>> updateMedia(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID media phải là số nguyên dương.")
            Long mediaId,

            @Valid @RequestBody UpdateMediaRequest request
    ) {
        return ResponseEntity.ok(
                ApiResponse.success(
                        "Cập nhật media thành công.",
                        mediaService.updateMedia(userId(jwt), mediaId, request)
                )
        );
    }

    @DeleteMapping("/{mediaId}")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<Void>> deleteMedia(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID media phải là số nguyên dương.")
            Long mediaId
    ) {
        mediaService.deleteMedia(userId(jwt), mediaId);

        return ResponseEntity.ok(ApiResponse.success("Xóa media thành công.", null));
    }

    @GetMapping("/manager")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<PaginatedData<MediaResponse>>> getManagerMediaList(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @ModelAttribute ManagerMediaFilterRequest request
    ) {
        return ResponseEntity.ok(
                page("Lấy danh sách media thành công.",
                        mediaService.getManagerMediaList(userId(jwt), request))
        );
    }

    @PostMapping("/{mediaId}/hide")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<Void>> hideMedia(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID media phải là số nguyên dương.")
            Long mediaId,

            @Valid @RequestBody(required = false) MediaModerationRequest request
    ) {
        mediaService.hideMedia(userId(jwt), mediaId, request);

        return ResponseEntity.ok(ApiResponse.success("Ẩn media thành công.", null));
    }

    @PostMapping("/{mediaId}/restore")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<Void>> restoreMedia(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID media phải là số nguyên dương.")
            Long mediaId,

            @Valid @RequestBody(required = false) MediaModerationRequest request
    ) {
        mediaService.restoreMedia(userId(jwt), mediaId, request);

        return ResponseEntity.ok(ApiResponse.success("Khôi phục media thành công.", null));
    }

    @PostMapping("/{mediaId}/home-hero")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<MediaResponse>> setHomeHero(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID media phải là số nguyên dương.")
            Long mediaId
    ) {
        return ResponseEntity.ok(
                ApiResponse.success(
                        "Đặt ảnh trang chủ thành công.",
                        mediaService.setHomeHero(userId(jwt), mediaId)
                )
        );
    }

    @DeleteMapping("/{mediaId}/home-hero")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<MediaResponse>> unsetHomeHero(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID media phải là số nguyên dương.")
            Long mediaId
    ) {
        return ResponseEntity.ok(
                ApiResponse.success(
                        "Bỏ ảnh trang chủ thành công.",
                        mediaService.unsetHomeHero(userId(jwt), mediaId)
                )
        );
    }

    // ==================== Helpers ====================

    private Long userId(Jwt jwt) {
        return Long.valueOf(Objects.requireNonNull(jwt.getSubject()));
    }

    /** Endpoint public: chưa đăng nhập thì jwt = null. */
    private Long userIdOrNull(Jwt jwt) {
        return jwt == null ? null : userId(jwt);
    }

    private ApiResponse<PaginatedData<MediaResponse>> page(String message, Page<MediaResponse> page) {
        PaginationMetadata pagination = new PaginationMetadata(
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages(),
                page.hasNext(),
                page.hasPrevious()
        );

        return ApiResponse.successPage(message, page.getContent(), pagination);
    }
}
