package com.thienpm.footballclub.match.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public record CreateMatchRequest(

        @NotBlank(message = "Tên đội A không được để trống")
        @Size(max = 70, message = "Tên đội không được vượt quá 70 ký tự")
        String teamAName,

        @NotBlank(message = "Tên đội B không được để trống")
        @Size(max = 70, message = "Tên đội không được vượt quá 70 ký tự")
        String teamBName,

        @NotNull(message = "Thời gian thi đấu không được để trống")
        LocalDateTime startAt,

        @Size(max = 255, message = "Địa điểm không được vượt quá 255 ký tự")
        String location
) {
}
