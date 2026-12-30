package com.thienpm.footballclub.comment.dto;

import jakarta.validation.constraints.Size;

public record CommentModerationRequest(
        @Size(max = 500, message = "Lý do không được vượt quá 500 ký tự")
        String reason
) {
}
