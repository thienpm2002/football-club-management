package com.thienpm.footballclub.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank(message = "Email không được để trống.")
        @Email(message = "Email không đúng định dạng.")
        @Size(max = 255, message = "Email không được vượt quá 255 ký tự.")
        String email,

        @NotBlank(message = "Mật khẩu không được để trống.")
        @Size(
                min = 8,
                max = 100,
                message = "Mật khẩu phải có từ 8 đến 100 ký tự."
        )
        String password
) {
}
