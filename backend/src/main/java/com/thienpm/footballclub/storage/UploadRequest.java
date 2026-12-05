package com.thienpm.footballclub.storage;

import java.util.Set;

/**
 * Yêu cầu tạo ticket upload.
 * key do SERVER sinh (xem StorageKeys), không có đuôi file.
 * contentType và sizeBytes là lời khai của client.
 */
public record UploadRequest(
        String key,
        MediaKind kind,
        StorageVisibility visibility,
        String contentType,
        long sizeBytes,
        Set<String> allowedContentTypes
) {}
