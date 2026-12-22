ALTER TABLE contribution_campaigns
    MODIFY COLUMN period_month INT NULL,
    MODIFY COLUMN period_year INT NULL,
    MODIFY COLUMN generated_period_year INT
        GENERATED ALWAYS AS (
            CASE
                WHEN campaign_type = 'MONTHLY' THEN period_year
                ELSE NULL
            END
        ) STORED,
    MODIFY COLUMN generated_period_month INT
        GENERATED ALWAYS AS (
            CASE
                WHEN campaign_type = 'MONTHLY' THEN period_month
                ELSE NULL
            END
        ) STORED;