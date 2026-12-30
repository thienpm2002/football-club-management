package com.thienpm.footballclub.event.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record SetEventCoverRequest(

        @NotNull(message = "ID ảnh không được để trống")
        @Positive(message = "ID ảnh phải là số nguyên dương")
        Long mediaId
) {
}
