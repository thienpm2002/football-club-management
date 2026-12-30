package com.thienpm.footballclub.comment.dto;

public record CommentUserResponse(
        Long id,
        String displayName,
        String avatarUrl
) {
}
