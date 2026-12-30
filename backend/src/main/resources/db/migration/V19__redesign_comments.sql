-- 1. Cột mới và mặc định cho status
ALTER TABLE comments
    MODIFY COLUMN status VARCHAR(20) NOT NULL DEFAULT 'VISIBLE',
    ADD COLUMN reply_to_user_id BIGINT NULL AFTER parent_comment_id;

-- 2. Đích của khóa ngoại ghép (cha và con phải cùng video)
ALTER TABLE comments
    ADD CONSTRAINT uk_comments_id_media UNIQUE (id, media_id);

-- 3. Index mới (tạo trước khi bỏ index cũ để khóa ngoại media luôn có index)
ALTER TABLE comments
    ADD INDEX idx_comments_media_root_created (media_id, parent_comment_id, created_at, id),
    ADD INDEX idx_comments_parent_media_created (parent_comment_id, media_id, created_at, id);

ALTER TABLE comments
DROP INDEX idx_comments_media_parent_created;

-- 4. Thay khóa ngoại cha bằng khóa ngoại ghép
ALTER TABLE comments
DROP FOREIGN KEY fk_comments_parent;

ALTER TABLE comments
    ADD CONSTRAINT fk_comments_parent
        FOREIGN KEY (parent_comment_id, media_id) REFERENCES comments (id, media_id)
            ON UPDATE RESTRICT ON DELETE RESTRICT,
    ADD CONSTRAINT fk_comments_reply_to_user
        FOREIGN KEY (reply_to_user_id) REFERENCES users (id)
            ON UPDATE RESTRICT ON DELETE RESTRICT;

-- 5. Ràng buộc dữ liệu
ALTER TABLE comments
    ADD CONSTRAINT chk_comments_deleted_at
        CHECK ((status = 'DELETED') = (deleted_at IS NOT NULL)),
    ADD CONSTRAINT chk_comments_content_not_blank
        CHECK (CHAR_LENGTH(TRIM(content)) > 0),
    ADD CONSTRAINT chk_comments_reply_to
        CHECK (reply_to_user_id IS NULL OR parent_comment_id IS NOT NULL);
