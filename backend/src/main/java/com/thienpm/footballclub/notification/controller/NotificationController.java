package com.thienpm.footballclub.notification.controller;

import com.thienpm.footballclub.common.response.ApiResponse;
import com.thienpm.footballclub.notification.dto.NotificationCursorRequest;
import com.thienpm.footballclub.notification.dto.NotificationListResponse;
import com.thienpm.footballclub.notification.dto.NotificationResponse;
import com.thienpm.footballclub.notification.service.NotificationService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.Objects;

@RestController
@RequestMapping("/api/v1/notifications")
@Validated
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    /**
     * Lấy danh sách thông báo theo cursor.
     */
    @GetMapping
    public ResponseEntity<ApiResponse<NotificationListResponse>> getNotifications(
            @AuthenticationPrincipal Jwt jwt,

            @Valid @ModelAttribute NotificationCursorRequest request
    ) {

        Long userId = Long.valueOf(
                Objects.requireNonNull(jwt.getSubject())
        );

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Lấy danh sách thông báo thành công.",
                        notificationService.getNotifications(
                                userId,
                                request.cursorCreatedAt(),
                                request.cursorId(),
                                request.size()
                        )
                )
        );
    }

    /**
     * Lấy số lượng thông báo chưa đọc.
     */
    @GetMapping("/unread-count")
    public ResponseEntity<ApiResponse<Long>> getUnreadCount(
            @AuthenticationPrincipal Jwt jwt
    ) {
        Long userId = Long.valueOf(
                Objects.requireNonNull(jwt.getSubject())
        );

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Lấy số lượng thông báo chưa đọc thành công.",
                        notificationService.getUnreadCount(userId)
                )
        );
    }

    /**
     * Đánh dấu một thông báo đã đọc.
     */
    @PatchMapping("/{notificationId}/read")
    public ResponseEntity<ApiResponse<NotificationResponse>> markAsRead(
            @Positive(message = "ID thông báo phải là số nguyên dương.")
            @PathVariable Long notificationId,

            @AuthenticationPrincipal Jwt jwt
    ) {
        Long userId = Long.valueOf(
                Objects.requireNonNull(jwt.getSubject())
        );

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Đánh dấu thông báo đã đọc thành công.",
                        notificationService.markAsRead(notificationId, userId)
                )
        );
    }

    /**
     * Đánh dấu tất cả thông báo đã đọc.
     */
    @PatchMapping("/read-all")
    public ResponseEntity<ApiResponse<Integer>> markAllAsRead(
            @AuthenticationPrincipal Jwt jwt
    ) {

        Long userId = Long.valueOf(
                Objects.requireNonNull(jwt.getSubject())
        );

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Đánh dấu tất cả thông báo đã đọc thành công.",
                        notificationService.markAllAsRead(userId)
                )
        );
    }
}
