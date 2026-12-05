package com.thienpm.footballclub.storage;

/** Thông tin file thật do nhà cung cấp trả về, không phải do client khai. */
public record StoredObject(
        long sizeBytes,
        String contentType,
        Integer width,
        Integer height,
        Integer durationSeconds
) {}
