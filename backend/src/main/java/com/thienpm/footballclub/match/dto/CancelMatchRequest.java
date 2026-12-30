package com.thienpm.footballclub.match.dto;

import jakarta.validation.constraints.Size;

public record CancelMatchRequest(
        @Size(max = 500, message = "Lý do hủy trận đấu không được vượt quá 500 ký tự")
        String reason
) {
}
