package com.thienpm.footballclub.user.dto;

import jakarta.validation.constraints.NotBlank;

public record UpdateUserRoleRequest(
        @NotBlank(message = "Role không được để trống.")
        String role
) {
}
