ALTER TABLE events
    ADD COLUMN cover_media_id BIGINT NULL,
    ADD CONSTRAINT fk_events_cover_media
        FOREIGN KEY (cover_media_id) REFERENCES media (id)
            ON UPDATE RESTRICT ON DELETE SET NULL;