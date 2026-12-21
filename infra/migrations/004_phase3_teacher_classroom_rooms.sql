-- EduQuest Phase 3 Migration: Teacher Classroom & Room Lifecycle Management

-- 1. Update game_sessions status lifecycle to WAITING -> STARTING -> ACTIVE -> PAUSED -> FINISHED
ALTER TABLE game_sessions
    DROP CONSTRAINT IF EXISTS game_sessions_status_check;

UPDATE game_sessions
SET status = CASE status
    WHEN 'lobby' THEN 'WAITING'
    WHEN 'active' THEN 'ACTIVE'
    WHEN 'boss_phase' THEN 'ACTIVE'
    WHEN 'completed' THEN 'FINISHED'
    WHEN 'aborted' THEN 'FINISHED'
    ELSE status
END;

ALTER TABLE game_sessions
    ALTER COLUMN status SET DEFAULT 'WAITING';

ALTER TABLE game_sessions
    ADD CONSTRAINT game_sessions_status_check
        CHECK (status IN ('WAITING', 'STARTING', 'ACTIVE', 'PAUSED', 'FINISHED'));

-- Allow all Phase 3 showcase game modes in game_skin
ALTER TABLE game_sessions
    DROP CONSTRAINT IF EXISTS game_sessions_game_skin_check;

ALTER TABLE game_sessions
    ADD CONSTRAINT game_sessions_game_skin_check
        CHECK (game_skin IN ('tower_defense', 'speed_race', 'bazaar', 'team_campaign'));

-- Add room metadata columns
ALTER TABLE game_sessions
    ADD COLUMN IF NOT EXISTS title TEXT NOT NULL DEFAULT 'Riyaziyyat Oyun Sessiyası',
    ADD COLUMN IF NOT EXISTS paused_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS finished_at TIMESTAMPTZ;

-- Recreate active room PIN partial unique index for new lifecycle states
DROP INDEX IF EXISTS idx_active_room_pin;
CREATE UNIQUE INDEX idx_active_room_pin
    ON game_sessions (room_pin)
    WHERE status IN ('WAITING', 'STARTING', 'ACTIVE', 'PAUSED') AND room_pin IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_game_sessions_host_status
    ON game_sessions (host_teacher_id, status, created_at DESC);

-- 2. Seed core Azerbaijani Mathematics curriculum topics (Grades 5–7 MVP + base placeholders for 8–11)
INSERT INTO curriculum_subjects (subject_slug, name_az)
VALUES ('mathematics', 'Riyaziyyat')
ON CONFLICT (subject_slug) DO NOTHING;

INSERT INTO curriculum_topics (subject_slug, grade_level, standard_code, title_az, sort_order)
VALUES
    ('mathematics', 5, 'AZ-MATH-G5-U1-T1', 'Natural ədədlər və mərtəbə vahidləri', 1),
    ('mathematics', 5, 'AZ-MATH-G5-U2-T1', 'Adi kəsrlərin oxunuşu və müqayisəsi', 2),
    ('mathematics', 5, 'AZ-MATH-G5-U3-T1', 'Onluq kəsrlər üzərində əməllər', 3),
    ('mathematics', 5, 'AZ-MATH-G5-U4-T1', 'Düzbucaqlının perimetri və sahəsi', 4),
    ('mathematics', 6, 'AZ-MATH-G6-U1-T1', 'Bölünmə əlamətləri, ƏBOB və ƏKOB', 1),
    ('mathematics', 6, 'AZ-MATH-G6-U2-T1', 'Adi kəsrlərin müqayisəsi və ixtisarı', 2),
    ('mathematics', 6, 'AZ-MATH-G6-U2-T3', 'Müxtəlif məxrəcli kəsrlərin toplanması', 3),
    ('mathematics', 6, 'AZ-MATH-G6-U3-T2', 'Nisbət, tənasüb və faiz məsələləri', 4),
    ('mathematics', 7, 'AZ-MATH-G7-U1-T1', 'Rasional ədədlər və ədəd oxu', 1),
    ('mathematics', 7, 'AZ-MATH-G7-U2-T1', 'Birhədlilər və çoxhədlilər', 2),
    ('mathematics', 7, 'AZ-MATH-G7-U3-T1', 'Bir dəyişənli xətti tənliklər', 3),
    ('mathematics', 7, 'AZ-MATH-G7-U4-T1', 'Üçbucaqlar və bucaq xassələri', 4),
    ('mathematics', 8, 'AZ-MATH-G8-U1-T1', 'Kvadrat köklər və kvadrat tənliklər', 1),
    ('mathematics', 9, 'AZ-MATH-G9-U1-T1', 'Funksiyalar və qrafiklər', 1),
    ('mathematics', 10, 'AZ-MATH-G10-U1-T1', 'Triqonometrik funksiyalar', 1),
    ('mathematics', 11, 'AZ-MATH-G11-U1-T1', 'Törəmə və inteqralın əsasları', 1)
ON CONFLICT (standard_code) DO NOTHING;
