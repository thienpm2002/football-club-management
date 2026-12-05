package com.thienpm.footballclub.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(

        @NotBlank(message = "Email không được để trống.")
        @Email(message = "Email không đúng định dạng.")
        @Size(max = 255, message = "Email không được vượt quá 255 ký tự")
        String email,

        @NotBlank(message = "Mật khẩu không được để trống.")
        @Size(
                min = 8,
                max = 100,
                message = "Mật khẩu phải có từ 8 đến 100 ký tự."
        )
        String password,

        @NotBlank(message = "Tên hiển thị không được để trống.")
        @Size(
                min = 3,
                max = 100,
                message = "Tên hiển thị phải có từ 3 đến 100 ký tự."
        )
        String displayName,

        @Pattern(
                regexp = "^$|^[0-9+()\\-\\s]{8,20}$",
                message = "Số điện thoại không đúng định dạng."
        )
        String phone

) {
}
