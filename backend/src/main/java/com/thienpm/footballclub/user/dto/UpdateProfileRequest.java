package com.thienpm.footballclub.user.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(

        @Size(
                min = 3,
                max = 100,
                message = "Tên hiển thị phải có từ 3 đến 100 ký tự."
        )
        @Pattern(
                regexp = ".*\\S.*",
                message = "Tên hiển thị không được chỉ chứa khoảng trắng."
        )
        String newDisplayName,

        @Pattern(
                regexp = "^$|^[0-9+()\\s-]{8,20}$",
                message = "Số điện thoại không đúng định dạng."
        )
        String newPhone
) {
}
