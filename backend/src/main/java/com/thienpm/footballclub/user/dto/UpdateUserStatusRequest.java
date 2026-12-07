package com.thienpm.footballclub.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateUserStatusRequest(
        @NotBlank(message = "Trạng thái tài khoản không được để trống.")
        String accountStatus,

        @Size(max = 500, message = "Lý do không được vượt quá 500 ký tự")
        String reason
) {
}