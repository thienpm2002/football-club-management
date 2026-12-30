package com.thienpm.footballclub.comment.controller;

import com.thienpm.footballclub.comment.dto.*;
import com.thienpm.footballclub.comment.service.CommentService;
import com.thienpm.footballclub.common.response.ApiResponse;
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
@RequestMapping("/api/v1")
@Validated
@RequiredArgsConstructor
public class CommentController {

    private final CommentService commentService;

    // ==================== Public  ====================

    @GetMapping("/media/{mediaId}/comments")
    public ResponseEntity<ApiResponse<CommentListResponse>> getComments(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID media phải là số nguyên dương.")
            Long mediaId,

            @Valid @ModelAttribute CommentCursorRequest request
    ) {
        return ResponseEntity.ok(
                ApiResponse.success("Lấy danh sách bình luận thành công.",
                        commentService.getComments(userIdOrNull(jwt), mediaId, request))
        );
    }

    @GetMapping("/comments/{commentId}")
    public ResponseEntity<ApiResponse<CommentResponse>> getComment(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID bình luận phải là số nguyên dương.")
            Long commentId
    ) {
        return ResponseEntity.ok(
                ApiResponse.success("Lấy bình luận thành công.",
                        commentService.getComment(userIdOrNull(jwt), commentId))
        );
    }

    @GetMapping("/comments/{commentId}/replies")
    public ResponseEntity<ApiResponse<CommentListResponse>> getReplies(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID bình luận phải là số nguyên dương.")
            Long commentId,

            @Valid @ModelAttribute CommentCursorRequest request
    ) {
        return ResponseEntity.ok(
                ApiResponse.success("Lấy danh sách trả lời thành công.",
                        commentService.getReplies(userIdOrNull(jwt), commentId, request))
        );
    }

    // ==================== Thành viên ====================

    @PostMapping("/media/{mediaId}/comments")
    public ResponseEntity<ApiResponse<CommentResponse>> createComment(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID media phải là số nguyên dương.")
            Long mediaId,

            @Valid @RequestBody CreateCommentRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                ApiResponse.success("Đăng bình luận thành công.",
                        commentService.createComment(userId(jwt), mediaId, request))
        );
    }

    @DeleteMapping("/comments/{commentId}")
    public ResponseEntity<ApiResponse<Void>> deleteComment(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID bình luận phải là số nguyên dương.")
            Long commentId
    ) {
        commentService.deleteComment(userId(jwt), commentId);
        return ResponseEntity.ok(ApiResponse.success("Xóa bình luận thành công.", null));
    }

    // ==================== Manager ====================

    @PostMapping("/comments/{commentId}/hide")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<Void>> hideComment(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID bình luận phải là số nguyên dương.")
            Long commentId,

            @Valid @RequestBody(required = false) CommentModerationRequest request
    ) {
        commentService.hideComment(userId(jwt), commentId, request);
        return ResponseEntity.ok(ApiResponse.success("Ẩn bình luận thành công.", null));
    }

    @PostMapping("/comments/{commentId}/restore")
    @PreAuthorize("hasRole('CLUB_MANAGER')")
    public ResponseEntity<ApiResponse<Void>> restoreComment(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable
            @Positive(message = "ID bình luận phải là số nguyên dương.")
            Long commentId,

            @Valid @RequestBody(required = false) CommentModerationRequest request
    ) {
        commentService.restoreComment(userId(jwt), commentId, request);
        return ResponseEntity.ok(ApiResponse.success("Khôi phục bình luận thành công.", null));
    }

    // ==================== Helpers ====================

    private Long userId(Jwt jwt) {
        return Long.valueOf(Objects.requireNonNull(jwt.getSubject()));
    }

    private Long userIdOrNull(Jwt jwt) {
        return jwt == null ? null : userId(jwt);
    }

}
