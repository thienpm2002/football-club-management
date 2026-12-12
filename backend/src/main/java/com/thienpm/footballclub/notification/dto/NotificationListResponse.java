package com.thienpm.footballclub.notification.dto;

import java.util.List;

public record NotificationListResponse(
        List<NotificationResponse> content,
        NotificationCursorResponse nextCursor,
        boolean hasNext
) {
}
