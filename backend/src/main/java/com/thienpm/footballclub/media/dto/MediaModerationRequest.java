package com.thienpm.footballclub.media.dto;

import jakarta.validation.constraints.Size;

public record MediaModerationRequest(
        @Size(max = 500, message = "Lý do không được vượt quá 500 ký tự")
        String reason
) {
}
