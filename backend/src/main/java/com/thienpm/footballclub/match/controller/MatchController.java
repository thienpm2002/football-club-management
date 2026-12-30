package com.thienpm.footballclub.match.controller;

import com.thienpm.footballclub.common.response.ApiResponse;
import com.thienpm.footballclub.common.response.PaginatedData;
import com.thienpm.footballclub.common.response.PaginationMetadata;
import com.thienpm.footballclub.match.dto.*;
import com.thienpm.footballclub.match.service.MatchService;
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
@RequestMapping("/api/v1")
@Validated
@RequiredArgsConstructor
public class MatchController {

    private final MatchService matchService;

    // ==================== Public ====================

    @GetMapping("/events/{eventId}/matches")
    public ResponseEntity<ApiResponse<PaginatedData<MatchResponse>>> getEventMatches(
            @PathVariable
            @Positive(message = "ID sự kiện phải là số nguyên dương.")
            Long eventId,

            @Valid @ModelAttribute MatchFilterRequest request
    ) {
        Page<MatchResponse> page = matchService.getEventMatches(eventId, request);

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
                        "Lấy danh sách trận đấu thành công.",
                        page.getContent(),
                        pagination
                )
        );
    }

    @GetMapping("/matches/{matchId}")
    public ResponseEntity<ApiResponse<MatchResponse>> getMatch(
            @PathVariable
            @Positive(message = "ID trận đấu phải là số nguyên dương.")
            Long matchId
    ) {
        return ResponseEntity.ok(
                ApiResponse.success(
                        "Lấy thông tin chi tiết trận đấu thành công.",
                        matchService.getMatch(matchId)
                )
        );
    }

    // ==================== Club Manager ====================

    @PostMapping("/events/{eventId}/matches")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<MatchResponse>> createMatch(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID sự kiện phải là số nguyên dương.")
            Long eventId,

            @Valid @RequestBody CreateMatchRequest request
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                        "Tạo trận đấu thành công.",
                        matchService.createMatch(userId, eventId, request)
                ));
    }

    @PatchMapping("/matches/{matchId}")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<MatchResponse>> updateMatch(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID trận đấu phải là số nguyên dương.")
            Long matchId,

            @Valid @RequestBody UpdateMatchRequest request
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Cập nhật trận đấu thành công.",
                        matchService.updateMatch(userId, matchId, request)
                ));
    }

    @PatchMapping("/matches/{matchId}/result")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<MatchResponse>> updateMatchResult(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID trận đấu phải là số nguyên dương.")
            Long matchId,

            @Valid @RequestBody UpdateMatchResultRequest request
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Cập nhật tỷ số trận đấu thành công.",
                        matchService.updateMatchResult(userId, matchId, request)
                ));
    }

    @PostMapping("/matches/{matchId}/cancel")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<Void>> cancelMatch(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID trận đấu phải là số nguyên dương.")
            Long matchId,

            @Valid @RequestBody(required = false) CancelMatchRequest request
    ) {
        Long userId = Long.valueOf(Objects.requireNonNull(jwt.getSubject()));

        matchService.cancelMatch(userId, matchId, request);

        return ResponseEntity.ok(
                ApiResponse.success("Hủy trận đấu thành công.", null)
        );
    }
}
