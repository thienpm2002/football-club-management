-- 1. Xóa các CHECK constraint cũ
ALTER TABLE matches DROP CHECK chk_matches_score_pair;

ALTER TABLE matches DROP CHECK chk_matches_score_status;

ALTER TABLE matches DROP CHECK chk_matches_status;


-- 2. Chuẩn hóa tên cột đội và tỷ số
ALTER TABLE matches RENAME COLUMN opponent TO team_b_name;

ALTER TABLE matches RENAME COLUMN home_score TO team_a_score;

ALTER TABLE matches RENAME COLUMN away_score TO team_b_score;

-- 3. Thêm tên đội A
ALTER TABLE matches ADD COLUMN team_a_name VARCHAR(150) NOT NULL AFTER event_id;


-- 4. Cập nhật CHECK constraint trạng thái
ALTER TABLE matches
    ADD CONSTRAINT chk_matches_status
        CHECK (
            status IN (
                       'SCHEDULED',
                       'ONGOING',
                       'COMPLETED',
                       'CANCELLED'
                )
            );


-- 5. Hai đội phải có tỷ số đồng thời hoặc cùng NULL
ALTER TABLE matches
    ADD CONSTRAINT chk_matches_score_pair
        CHECK (
            (team_a_score IS NULL) = (team_b_score IS NULL)
            );


-- 6. Trận hoàn thành bắt buộc có đủ tỷ số
ALTER TABLE matches
    ADD CONSTRAINT chk_matches_score_status
        CHECK (
            status <> 'COMPLETED'
                OR (
                team_a_score IS NOT NULL
                    AND team_b_score IS NOT NULL
                )
            );