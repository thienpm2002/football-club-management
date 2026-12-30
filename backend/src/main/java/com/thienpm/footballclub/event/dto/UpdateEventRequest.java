package com.thienpm.footballclub.event.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

/**
 * PATCH: field nào null thì giữ nguyên.
 * description/location gửi chuỗi rỗng để xóa giá trị.
 */
public record UpdateEventRequest(

        @Pattern(regexp = ".*\\S.*", message = "Tên sự kiện không được để trống")
        @Size(max = 150, message = "Tên sự kiện không được vượt quá 150 ký tự")
        String name,

        @Size(max = 5000, message = "Mô tả không được vượt quá 5000 ký tự")
        String description,

        @Size(max = 255, message = "Địa điểm không được vượt quá 255 ký tự")
        String location,

        LocalDateTime startAt,

        LocalDateTime endAt,

        Boolean clearEndAt
) {
}
