package com.thienpm.footballclub.notification.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import org.springframework.format.annotation.DateTimeFormat;

import java.time.LocalDateTime;

public record NotificationCursorRequest(

        @Min(value = 1, message = "Số lượng thông báo tối thiểu là 1.")
        @Max(value = 50, message = "Số lượng thông báo tối đa là 50.")
        Integer size,

        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
        LocalDateTime cursorCreatedAt,

        @Positive(message = "ID cursor phải lớn hơn 0.")
        Long cursorId

) {
}
