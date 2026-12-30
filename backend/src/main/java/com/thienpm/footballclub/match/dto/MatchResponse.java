package com.thienpm.footballclub.match.dto;

import com.thienpm.footballclub.match.enums.MatchStatus;

import java.time.LocalDateTime;

public record MatchResponse(
        Long id,
        Long eventId,
        String teamAName,
        String teamBName,
        LocalDateTime startAt,
        String location,
        Integer teamAScore,
        Integer teamBScore,
        MatchStatus status,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
