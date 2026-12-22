CREATE TABLE expense_evidences (
       id BIGINT NOT NULL AUTO_INCREMENT,
       expense_id BIGINT NOT NULL,
       uploaded_by BIGINT NOT NULL,
       storage_key VARCHAR(500) NOT NULL,
       content_type VARCHAR(100) NOT NULL,
       size_bytes BIGINT NOT NULL,
       width INT NULL,
       height INT NULL,
       created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
       PRIMARY KEY (id),
       CONSTRAINT uk_expense_evidences_key UNIQUE (storage_key),
       CONSTRAINT chk_expense_evidences_size CHECK (size_bytes > 0),
       CONSTRAINT fk_expense_evidences_expense
           FOREIGN KEY (expense_id) REFERENCES expenses (id)
               ON UPDATE RESTRICT ON DELETE RESTRICT,
       CONSTRAINT fk_expense_evidences_uploader
           FOREIGN KEY (uploaded_by) REFERENCES users (id)
               ON UPDATE RESTRICT ON DELETE RESTRICT,
       INDEX idx_expense_evidences_expense_created (expense_id, created_at)
) ENGINE=InnoDB;