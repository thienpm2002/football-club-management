package com.thienpm.footballclub.match.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

/**
 * PATCH: field nào null thì giữ nguyên. location gửi chuỗi rỗng để xóa.
 */
public record UpdateMatchRequest(

        @Pattern(regexp = ".*\\S.*", message = "Tên đội A không được để trống")
        @Size(max = 70, message = "Tên đội không được vượt quá 70 ký tự")
        String teamAName,

        @Pattern(regexp = ".*\\S.*", message = "Tên đội B không được để trống")
        @Size(max = 70, message = "Tên đội không được vượt quá 70 ký tự")
        String teamBName,

        LocalDateTime startAt,

        @Size(max = 255, message = "Địa điểm không được vượt quá 255 ký tự")
        String location
) {
}
