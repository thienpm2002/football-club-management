package com.thienpm.footballclub.auth.dto;

import com.thienpm.footballclub.common.validation.MaxBytes;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ResetPasswordRequest(

        @NotBlank(message = "Token đặt lại mật khẩu không được để trống.")
        String token,

        @NotBlank(message = "Mật khẩu không được để trống.")
        @Size(min = 8, message = "Mật khẩu phải có ít nhất 8 ký tự.")
        @MaxBytes(value = 72, message = "Mật khẩu quá dài (tối đa 72 ký tự không dấu).")
        String newPassword

) {
}

