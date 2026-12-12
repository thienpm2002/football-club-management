-- Add actor_id
ALTER TABLE notifications
    ADD COLUMN actor_id BIGINT NULL AFTER recipient_id;

-- Add foreign key for actor_id
ALTER TABLE notifications
    ADD CONSTRAINT fk_notifications_actor
        FOREIGN KEY (actor_id) REFERENCES users (id)
            ON UPDATE RESTRICT ON DELETE SET NULL;

-- Create new indexes before dropping the old index
CREATE INDEX idx_notifications_recipient_created
    ON notifications (recipient_id, created_at DESC, id DESC);

CREATE INDEX idx_notifications_recipient_read
    ON notifications (recipient_id, read_at);

-- Drop old index
DROP INDEX idx_notifications_recipient_read_created
    ON notifications;

-- Drop duplicated read status column
ALTER TABLE notifications
DROP COLUMN is_read;
