package com.thienpm.footballclub.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ResetPasswordRequest(

        @NotBlank(message = "Token đặt lại mật khẩu không được để trống.")
        String token,

        @NotBlank(message = "Mật khẩu không được để trống.")
        @Size(
                min = 8,
                max = 100,
                message = "Mật khẩu phải có từ 8 đến 100 ký tự."
        )
        String newPassword

) {
}

