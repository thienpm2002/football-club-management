-- Store the R2 object key for user avatars.
-- avatar_url is kept for avatars provided by external login providers.
ALTER TABLE users
    ADD COLUMN avatar_storage_key VARCHAR(500) NULL AFTER avatar_url;