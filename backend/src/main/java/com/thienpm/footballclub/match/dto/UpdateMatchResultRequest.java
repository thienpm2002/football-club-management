package com.thienpm.footballclub.match.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** homeScore: bàn thắng của CLB; awayScore: bàn thắng của đối thủ. */
public record UpdateMatchResultRequest(

        @NotNull @Min(0) @Max(99) Integer teamAScore,
        @NotNull @Min(0) @Max(99) Integer teamBScore
) {
}
