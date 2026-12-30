package com.thienpm.footballclub.comment.dto;

import com.thienpm.footballclub.comment.enums.CommentStatus;

import java.time.LocalDateTime;

/**
 * Bình luận bị ẩn/xóa: content/author/replyTo = null (trừ manager vẫn thấy nội dung bình luận HIDDEN).
 */
public record CommentResponse(
        Long id,
        Long mediaId,
        Long parentCommentId,
        String content,
        CommentStatus status,
        CommentUserResponse author,
        CommentUserResponse replyTo,
        long replyCount,
        boolean canDelete,
        LocalDateTime createdAt
) {
}
