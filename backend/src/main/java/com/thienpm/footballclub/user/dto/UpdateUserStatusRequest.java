package com.thienpm.footballclub.user.dto;

import jakarta.validation.constraints.NotBlank;

public record UpdateUserStatusRequest(
        @NotBlank(message = "Trạng thái tài khoản không được để trống.")
        String status
) {
}