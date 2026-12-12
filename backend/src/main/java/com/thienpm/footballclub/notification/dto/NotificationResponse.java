package com.thienpm.footballclub.notification.dto;

import com.thienpm.footballclub.notification.enums.NotificationResourceType;
import com.thienpm.footballclub.notification.enums.NotificationType;

import java.time.LocalDateTime;

public record NotificationResponse(
        Long id,
        NotificationType type,
        String title,
        String content,
        NotificationResourceType relatedResourceType,
        Long relatedResourceId,
        boolean isRead,
        LocalDateTime createdAt
) {
}

