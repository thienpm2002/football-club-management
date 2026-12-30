package com.thienpm.footballclub.event.dto;

import com.thienpm.footballclub.event.enums.EventStatus;

import java.time.LocalDateTime;

public record EventResponse(
        Long id,
        String name,
        String description,
        String location,
        LocalDateTime startAt,
        LocalDateTime endAt,
        EventStatus status,
        Long coverMediaId,
        String coverImageUrl,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
