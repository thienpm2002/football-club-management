ALTER TABLE audit_records
    ADD COLUMN target_display_name VARCHAR(255) NULL,
    ADD COLUMN target_email VARCHAR(255) NULL,
    ADD COLUMN target_status VARCHAR(50) NULL;