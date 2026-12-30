package com.thienpm.footballclub.media.dto;

import com.thienpm.footballclub.media.enums.ModerationStatus;
import com.thienpm.footballclub.media.enums.UploadStatus;
import com.thienpm.footballclub.storage.MediaKind;
import com.thienpm.footballclub.storage.StorageVisibility;

import java.time.LocalDateTime;

public record MediaResponse(
        Long id,
        Long uploadedById,
        Long eventId,
        Long matchId,
        MediaKind mediaType,
        String title,
        String description,
        StorageVisibility visibility,
        ModerationStatus moderationStatus,
        UploadStatus uploadStatus,
        String contentType,
        Long sizeBytes,
        Integer width,
        Integer height,
        Integer durationSeconds,
        String url,
        String thumbnailUrl,
        String previewUrl,
        boolean homeHero,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
