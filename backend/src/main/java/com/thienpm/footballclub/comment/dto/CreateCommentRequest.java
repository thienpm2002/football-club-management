package com.thienpm.footballclub.comment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record CreateCommentRequest(
        @NotBlank(message = "Nội dung bình luận không được để trống")
        @Size(max = 2000, message = "Bình luận không được vượt quá 2000 ký tự")
        String content,

        @Positive(message = "ID bình luận cha phải là số nguyên dương")
        Long parentCommentId
) {
}
