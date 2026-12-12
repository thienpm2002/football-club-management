package com.thienpm.footballclub.notification.dto;

import java.time.LocalDateTime;

public record NotificationCursorResponse(
        LocalDateTime createdAt,
        Long id
) {
}
