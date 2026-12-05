package com.thienpm.footballclub.user.dto;

import jakarta.validation.constraints.NotBlank;

public record CompleteAvatarRequest(
        @NotBlank(message = "Storage key không được để trống.")
        String key
) {
}
