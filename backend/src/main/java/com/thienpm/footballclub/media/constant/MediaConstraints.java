package com.thienpm.footballclub.media.constant;

import com.thienpm.footballclub.storage.MediaKind;

import java.util.Map;
import java.util.Set;

public final class MediaConstraints {

    private MediaConstraints() {
    }

    public static final long MAX_IMAGE_SIZE_BYTES = 10L * 1024 * 1024;   // 10 MB
    public static final long MAX_VIDEO_SIZE_BYTES = 100L * 1024 * 1024;  // 100 MB

    /** Số bản ghi PENDING tối đa của một người, chặn việc xin ticket liên tục mà không upload. */
    public static final int MAX_PENDING_PER_USER = 20;

    public static final Map<MediaKind, Set<String>> ALLOWED_CONTENT_TYPES = Map.of(
            MediaKind.IMAGE, Set.of("image/jpeg", "image/png", "image/webp"),
            MediaKind.VIDEO, Set.of("video/mp4", "video/quicktime", "video/webm")
    );

    public static long maxSizeBytes(MediaKind kind) {
        return kind == MediaKind.VIDEO ? MAX_VIDEO_SIZE_BYTES : MAX_IMAGE_SIZE_BYTES;
    }
}
