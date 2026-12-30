package com.thienpm.footballclub.event.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public record CreateEventRequest(

        @NotBlank(message = "Tên sự kiện không được để trống")
        @Size(max = 150, message = "Tên sự kiện không được vượt quá 150 ký tự")
        String name,

        @Size(max = 5000, message = "Mô tả không được vượt quá 5000 ký tự")
        String description,

        @Size(max = 255, message = "Địa điểm không được vượt quá 255 ký tự")
        String location,

        @NotNull(message = "Thời gian bắt đầu không được để trống")
        LocalDateTime startAt,

        LocalDateTime endAt
) {
}
