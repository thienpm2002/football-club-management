package com.thienpm.footballclub.media.dto;

import jakarta.validation.constraints.Size;

/** PATCH: field nào null thì giữ nguyên; chuỗi rỗng sẽ xóa giá trị. */
public record UpdateMediaRequest(

        @Size(max = 150, message = "Tiêu đề không được vượt quá 150 ký tự")
        String title,

        @Size(max = 1000, message = "Mô tả không được vượt quá 1000 ký tự")
        String description
) {
}
