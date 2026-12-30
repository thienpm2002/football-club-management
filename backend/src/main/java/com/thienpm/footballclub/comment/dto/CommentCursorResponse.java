package com.thienpm.footballclub.comment.dto;

import java.time.LocalDateTime;

public record CommentCursorResponse(
        LocalDateTime createdAt,
        Long id
) {
}
