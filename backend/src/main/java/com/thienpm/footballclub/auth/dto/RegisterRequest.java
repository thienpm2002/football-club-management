package com.thienpm.footballclub.auth.dto;

import com.thienpm.footballclub.common.validation.MaxBytes;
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
        @Size(min = 8, message = "Mật khẩu phải có ít nhất 8 ký tự.")
        @MaxBytes(value = 72, message = "Mật khẩu quá dài (tối đa 72 ký tự không dấu).")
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
