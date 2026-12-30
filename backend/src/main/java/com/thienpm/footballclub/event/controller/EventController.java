package com.thienpm.footballclub.event.controller;

import com.thienpm.footballclub.common.response.ApiResponse;
import com.thienpm.footballclub.common.response.PaginatedData;
import com.thienpm.footballclub.common.response.PaginationMetadata;
import com.thienpm.footballclub.event.dto.*;
import com.thienpm.footballclub.event.service.EventService;
import com.thienpm.footballclub.event.dto.SetEventCoverRequest;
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
@RequestMapping("/api/v1/events")
@Validated
@RequiredArgsConstructor
public class EventController {

    private final EventService eventService;

    // ==================== Public ====================

    @GetMapping
    public ResponseEntity<ApiResponse<PaginatedData<EventResponse>>> getEvents(
            @Valid @ModelAttribute EventFilterRequest request
    ) {
        Page<EventResponse> page = eventService.getEvents(request);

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
                        "Lấy danh sách sự kiện thành công.",
                        page.getContent(),
                        pagination
                )
        );
    }

    @GetMapping("/{eventId}")
    public ResponseEntity<ApiResponse<EventResponse>> getEvent(
            @PathVariable
            @Positive(message = "ID sự kiện phải là số nguyên dương.")
            Long eventId
    ) {
        return ResponseEntity.ok(
                ApiResponse.success(
                        "Lấy thông tin chi tiết sự kiện thành công.",
                        eventService.getEvent(eventId)
                )
        );
    }

    // ==================== Club Manager ====================

    @PostMapping
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<EventResponse>> createEvent(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CreateEventRequest request
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                        "Tạo sự kiện thành công.",
                        eventService.createEvent(userId, request)
                ));
    }

    @PatchMapping("/{eventId}")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<EventResponse>> updateEvent(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID sự kiện phải là số nguyên dương.")
            Long eventId,

            @Valid @RequestBody UpdateEventRequest request
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Cập nhật sự kiện thành công.",
                        eventService.updateEvent(userId, eventId, request)
                ));
    }

    @PostMapping("/{eventId}/cancel")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<Void>> cancelEvent(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID sự kiện phải là số nguyên dương.")
            Long eventId,

            @Valid @RequestBody(required = false) CancelEventRequest request
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        eventService.cancelEvent(userId, eventId, request);

        return ResponseEntity.ok(
                ApiResponse.success("Hủy sự kiện thành công.", null)
        );
    }

    @PostMapping("/{eventId}/complete")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<Void>> completeEvent(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID sự kiện phải là số nguyên dương.")
            Long eventId
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        eventService.completeEvent(userId, eventId);

        return ResponseEntity.ok(
                ApiResponse.success("Hoàn thành sự kiện thành công.", null)
        );
    }

    @PutMapping("/{eventId}/cover")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<EventResponse>> setCover(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID sự kiện phải là số nguyên dương.")
            Long eventId,

            @Valid @RequestBody SetEventCoverRequest request
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Đặt ảnh bìa sự kiện thành công.",
                        eventService.setCover(userId, eventId, request.mediaId())
                )
        );
    }

    @DeleteMapping("/{eventId}/cover")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<EventResponse>> clearCover(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID sự kiện phải là số nguyên dương.")
            Long eventId
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Bỏ ảnh bìa sự kiện thành công.",
                        eventService.clearCover(userId, eventId)
                )
        );
    }
}
