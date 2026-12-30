ALTER TABLE media
    ADD COLUMN content_type VARCHAR(100) NOT NULL
    AFTER thumbnail_storage_key,
    ADD COLUMN size_bytes BIGINT NOT NULL
        AFTER content_type,
    ADD COLUMN width INT UNSIGNED NULL
        AFTER size_bytes,
    ADD COLUMN height INT UNSIGNED NULL
        AFTER width,
    ADD COLUMN duration_seconds INT UNSIGNED NULL
        AFTER height,
    ADD COLUMN upload_status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        AFTER moderation_status,
    ADD CONSTRAINT chk_media_size_bytes
        CHECK (size_bytes > 0),
    ADD CONSTRAINT chk_media_dimensions
        CHECK (
            (width IS NULL AND height IS NULL)
            OR (
                width IS NOT NULL
                AND height IS NOT NULL
                AND width > 0
                AND height > 0
            )
        ),
    ADD CONSTRAINT chk_media_duration
        CHECK (duration_seconds IS NULL OR media_type = 'VIDEO'),
    ADD CONSTRAINT chk_media_upload_status
        CHECK (upload_status IN ('PENDING', 'READY')),
    ADD CONSTRAINT uk_media_storage_key
        UNIQUE (storage_key),
    ADD CONSTRAINT uk_media_thumbnail_storage_key
        UNIQUE (thumbnail_storage_key),
    ADD INDEX idx_media_upload_status_created_at
        (upload_status, created_at);