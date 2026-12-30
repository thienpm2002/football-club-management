package com.thienpm.footballclub.user.dto;

import com.thienpm.footballclub.common.validation.MaxBytes;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChangePasswordRequest(

        @NotBlank(message = "Mật khẩu hiện tại không được để trống.")
        @Size(
                min = 8,
                max = 100,
                message = "Mật khẩu phải có từ 8 đến 100 ký tự."
        )
        String currentPassword,

        @NotBlank(message = "Mật khẩu mới không được để trống.")
        @Size(min = 8, message = "Mật khẩu phải có ít nhất 8 ký tự.")
        @MaxBytes(value = 72, message = "Mật khẩu quá dài (tối đa 72 ký tự không dấu).")
        String newPassword
) {
}
