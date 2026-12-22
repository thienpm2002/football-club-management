ALTER TABLE contributions
    ADD COLUMN active_opening_balance TINYINT
        GENERATED ALWAYS AS (
            CASE
                WHEN contribution_type = 'OPENING_BALANCE'
                    AND status = 'CONFIRMED'
                    THEN 1
                ELSE NULL
                END
            ) STORED,
    ADD CONSTRAINT uk_contributions_one_active_opening_balance
        UNIQUE (active_opening_balance);