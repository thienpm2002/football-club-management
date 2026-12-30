ALTER TABLE media
    ADD COLUMN is_home_hero TINYINT(1) NOT NULL DEFAULT 0;

CREATE INDEX idx_media_home_hero ON media (is_home_hero);