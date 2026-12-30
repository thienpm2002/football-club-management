package com.thienpm.footballclub.event.dto;

import jakarta.validation.constraints.Size;

public record CancelEventRequest(
        @Size(max = 500, message = "Lý do hủy sự kiện không được vượt quá 500 ký tự")
        String reason
) {
}
