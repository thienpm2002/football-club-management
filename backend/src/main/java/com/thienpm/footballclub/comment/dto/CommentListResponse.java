package com.thienpm.footballclub.comment.dto;

import java.util.List;

public record CommentListResponse(
        List<CommentResponse> content,
        CommentCursorResponse nextCursor,
        boolean hasNext
) {
}
