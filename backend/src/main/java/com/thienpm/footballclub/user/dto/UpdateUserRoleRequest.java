package com.thienpm.footballclub.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateUserRoleRequest(
        @NotBlank(message = "Role không được để trống.")
        String role,

        @Size(max = 500, message = "Lý do không được vượt quá 500 ký tự")
        String reason
) {
}
