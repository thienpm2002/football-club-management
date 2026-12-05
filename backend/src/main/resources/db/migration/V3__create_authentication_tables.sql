CREATE TABLE user_sessions (
                               id BIGINT NOT NULL AUTO_INCREMENT,
                               user_id BIGINT NOT NULL,
                               device_name VARCHAR(100) NULL,
                               user_agent VARCHAR(500) NULL,
                               ip_address VARCHAR(45) NULL,
                               last_used_at DATETIME(3) NULL,
                               expires_at DATETIME(3) NOT NULL,
                               revoked_at DATETIME(3) NULL,
                               revoke_reason VARCHAR(30) NULL,
                               created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
                               PRIMARY KEY (id),
                               CONSTRAINT fk_user_sessions_user
                                   FOREIGN KEY (user_id) REFERENCES users (id)
                                       ON UPDATE RESTRICT ON DELETE RESTRICT,
                               CONSTRAINT chk_user_sessions_expires_at
                                   CHECK (expires_at > created_at),
                               CONSTRAINT chk_user_sessions_revoked_at
                                   CHECK (revoked_at IS NULL OR revoked_at >= created_at),
                               CONSTRAINT chk_user_sessions_revoke_reason
                                   CHECK (
                                       revoke_reason IS NULL
                                           OR revoke_reason IN (
                                                                'LOGOUT',
                                                                'LOGOUT_ALL',
                                                                'PASSWORD_CHANGED',
                                                                'ACCOUNT_DISABLED',
                                                                'SECURITY_EVENT'
                                           )
                                       ),
                               INDEX idx_user_sessions_user_status (user_id, revoked_at, expires_at),
                               INDEX idx_user_sessions_expires_at (expires_at)
) ENGINE=InnoDB;

CREATE TABLE refresh_tokens (
                                id BIGINT NOT NULL AUTO_INCREMENT,
                                session_id BIGINT NOT NULL,
                                token_hash CHAR(64) NOT NULL,
                                issued_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
                                expires_at DATETIME(3) NOT NULL,
                                used_at DATETIME(3) NULL,
                                revoked_at DATETIME(3) NULL,
                                replaced_by_token_id BIGINT NULL,
                                PRIMARY KEY (id),
                                CONSTRAINT uk_refresh_tokens_token_hash
                                    UNIQUE (token_hash),
                                CONSTRAINT uk_refresh_tokens_replaced_by
                                    UNIQUE (replaced_by_token_id),
                                CONSTRAINT fk_refresh_tokens_session
                                    FOREIGN KEY (session_id) REFERENCES user_sessions (id)
                                        ON UPDATE RESTRICT ON DELETE RESTRICT,
                                CONSTRAINT fk_refresh_tokens_replaced_by
                                    FOREIGN KEY (replaced_by_token_id) REFERENCES refresh_tokens (id)
                                        ON UPDATE RESTRICT ON DELETE RESTRICT,
                                CONSTRAINT chk_refresh_tokens_expires_at
                                    CHECK (expires_at > issued_at),
                                CONSTRAINT chk_refresh_tokens_used_at
                                    CHECK (used_at IS NULL OR used_at >= issued_at),
                                CONSTRAINT chk_refresh_tokens_revoked_at
                                    CHECK (revoked_at IS NULL OR revoked_at >= issued_at),
                                INDEX idx_refresh_tokens_session_status (session_id, used_at, revoked_at),
                                INDEX idx_refresh_tokens_expires_at (expires_at)
) ENGINE=InnoDB;

CREATE TABLE email_verification_tokens (
                                           id BIGINT NOT NULL AUTO_INCREMENT,
                                           user_id BIGINT NOT NULL,
                                           token_hash CHAR(64) NOT NULL,
                                           expires_at DATETIME(3) NOT NULL,
                                           used_at DATETIME(3) NULL,
                                           revoked_at DATETIME(3) NULL,
                                           created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
                                           PRIMARY KEY (id),
                                           CONSTRAINT uk_email_verification_tokens_token_hash
                                               UNIQUE (token_hash),
                                           CONSTRAINT fk_email_verification_tokens_user
                                               FOREIGN KEY (user_id) REFERENCES users (id)
                                                   ON UPDATE RESTRICT ON DELETE RESTRICT,
                                           CONSTRAINT chk_email_verification_tokens_expires_at
                                               CHECK (expires_at > created_at),
                                           CONSTRAINT chk_email_verification_tokens_used_at
                                               CHECK (used_at IS NULL OR used_at >= created_at),
                                           CONSTRAINT chk_email_verification_tokens_revoked_at
                                               CHECK (revoked_at IS NULL OR revoked_at >= created_at),
                                           INDEX idx_email_verification_tokens_user_created (user_id, created_at),
                                           INDEX idx_email_verification_tokens_expires_at (expires_at)
) ENGINE=InnoDB;

CREATE TABLE password_reset_tokens (
                                       id BIGINT NOT NULL AUTO_INCREMENT,
                                       user_id BIGINT NOT NULL,
                                       token_hash CHAR(64) NOT NULL,
                                       expires_at DATETIME(3) NOT NULL,
                                       used_at DATETIME(3) NULL,
                                       revoked_at DATETIME(3) NULL,
                                       created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
                                       PRIMARY KEY (id),
                                       CONSTRAINT uk_password_reset_tokens_token_hash
                                           UNIQUE (token_hash),
                                       CONSTRAINT fk_password_reset_tokens_user
                                           FOREIGN KEY (user_id) REFERENCES users (id)
                                               ON UPDATE RESTRICT ON DELETE RESTRICT,
                                       CONSTRAINT chk_password_reset_tokens_expires_at
                                           CHECK (expires_at > created_at),
                                       CONSTRAINT chk_password_reset_tokens_used_at
                                           CHECK (used_at IS NULL OR used_at >= created_at),
                                       CONSTRAINT chk_password_reset_tokens_revoked_at
                                           CHECK (revoked_at IS NULL OR revoked_at >= created_at),
                                       INDEX idx_password_reset_tokens_user_created (user_id, created_at),
                                       INDEX idx_password_reset_tokens_expires_at (expires_at)
) ENGINE=InnoDB;
