ALTER TABLE matches
    ADD CONSTRAINT chk_matches_score_pair
        CHECK ((home_score IS NULL) = (away_score IS NULL));

ALTER TABLE matches
    ADD CONSTRAINT chk_matches_score_status
        CHECK (
            (status = 'COMPLETED' AND home_score IS NOT NULL)
                OR (status <> 'COMPLETED')
            );