package com.thienpm.footballclub.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

public record AvatarTicketRequest(
        @NotBlank(message = "Content type không được để trống.")
        String contentType,

        @Positive(message = "Kích thước tệp phải lớn hơn 0.")
        long size
) {
}
