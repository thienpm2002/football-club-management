ALTER TABLE contributions
    ADD CONSTRAINT uk_contribution_campaign_contributor
        UNIQUE (campaign_id, contributor_id);