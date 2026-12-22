-- EduQuest Phase 5 Migration: Core Single-Player Game Engine
-- Strictly single-player. Multiplayer remains deferred to Phase 6.

-- 1. Extend game_sessions for authoritative single-player state
ALTER TABLE game_sessions
    DROP CONSTRAINT IF EXISTS game_sessions_status_check;

ALTER TABLE game_sessions
    ADD CONSTRAINT game_sessions_status_check
        CHECK (status IN (
            'WAITING', 'STARTING', 'ACTIVE', 'PAUSED', 'FINISHED',
            'created', 'in_progress', 'paused', 'completed', 'abandoned', 'expired'
        ));

ALTER TABLE game_sessions
    DROP CONSTRAINT IF EXISTS game_sessions_game_skin_check;

ALTER TABLE game_sessions
    ADD CONSTRAINT game_sessions_game_skin_check
        CHECK (game_skin IN (
            'tower_defense', 'speed_race', 'mistake_bank', 'boss_battle',
            'bazaar', 'team_campaign'
        ));

ALTER TABLE game_sessions
    ADD COLUMN IF NOT EXISTS student_id UUID REFERENCES student_profiles(student_id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS game_state JSONB NOT NULL DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_game_sessions_student_status
    ON game_sessions (student_id, status, created_at DESC)
    WHERE student_id IS NOT NULL;

-- 2. Ordered session question assignments (prevents duplicates & enables idempotent answers)
CREATE TABLE IF NOT EXISTS game_session_questions (
    session_id UUID NOT NULL REFERENCES game_sessions(session_id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES questions(question_id) ON DELETE RESTRICT,
    position SMALLINT NOT NULL CHECK (position >= 1),
    question_version INT NOT NULL DEFAULT 1,
    time_limit_sec SMALLINT NOT NULL DEFAULT 45,
    answered_at TIMESTAMPTZ,
    is_correct BOOLEAN,
    score_awarded INT NOT NULL DEFAULT 0,
    response_time_ms INT,
    PRIMARY KEY (session_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_gsq_session_pos
    ON game_session_questions (session_id, position ASC);

-- 3. Persisted game completion results (one per completed session)
CREATE TABLE IF NOT EXISTS game_results (
    result_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL UNIQUE REFERENCES game_sessions(session_id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES student_profiles(student_id) ON DELETE CASCADE,
    game_type TEXT NOT NULL,
    total_questions INT NOT NULL CHECK (total_questions >= 0),
    correct_answers INT NOT NULL CHECK (correct_answers >= 0),
    accuracy_percent NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
    final_score INT NOT NULL DEFAULT 0 CHECK (final_score >= 0),
    xp_earned INT NOT NULL DEFAULT 0 CHECK (xp_earned >= 0),
    coins_earned INT NOT NULL DEFAULT 0 CHECK (coins_earned >= 0),
    total_time_ms INT NOT NULL DEFAULT 0 CHECK (total_time_ms >= 0),
    max_streak INT NOT NULL DEFAULT 0 CHECK (max_streak >= 0),
    outcome TEXT NOT NULL CHECK (outcome IN ('victory', 'completed', 'defeat')),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_game_results_student_time
    ON game_results (student_id, created_at DESC);

-- 4. Mistake Bank (spaced repetition review queue)
CREATE TABLE IF NOT EXISTS student_mistakes (
    mistake_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES student_profiles(student_id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES questions(question_id) ON DELETE RESTRICT,
    question_version INT NOT NULL DEFAULT 1,
    topic_id UUID NOT NULL REFERENCES curriculum_topics(topic_id),
    last_attempt_id UUID REFERENCES question_attempts(attempt_id) ON DELETE SET NULL,
    last_incorrect_answer JSONB,
    mistake_count INT NOT NULL DEFAULT 1 CHECK (mistake_count >= 1),
    successful_retries INT NOT NULL DEFAULT 0 CHECK (successful_retries >= 0),
    review_status TEXT NOT NULL DEFAULT 'new'
        CHECK (review_status IN ('new', 'learning', 'reviewing', 'mastered')),
    last_practiced_at TIMESTAMPTZ,
    next_review_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (student_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_student_mistakes_due
    ON student_mistakes (student_id, review_status, next_review_at ASC);

-- 5. Auditable idempotent wallet transactions
CREATE TABLE IF NOT EXISTS student_wallet_transactions (
    tx_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES student_profiles(student_id) ON DELETE CASCADE,
    session_id UUID REFERENCES game_sessions(session_id) ON DELETE SET NULL,
    xp_delta INT NOT NULL DEFAULT 0,
    coins_delta INT NOT NULL DEFAULT 0,
    reason TEXT NOT NULL,
    idempotency_key TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wallet_tx_student_time
    ON student_wallet_transactions (student_id, created_at DESC);

-- 6. Seed additional approved Mathematics questions (total >= 14 approved questions across Grades 5–8)
INSERT INTO questions (
    question_id, author_user_id, approved_by_user_id, visibility_scope,
    topic_id, subject_slug, grade_level, difficulty, question_type, status,
    public_payload, answer_key_payload, explanation_az, time_limit_sec, version
)
SELECT
    v.question_id::uuid,
    '00000000-0000-4000-8000-000000000900'::uuid,
    '00000000-0000-4000-8000-000000000900'::uuid,
    'global_verified',
    ct.topic_id,
    ct.subject_slug,
    ct.grade_level,
    v.difficulty,
    v.question_type,
    'approved',
    v.public_payload::jsonb,
    v.answer_key_payload::jsonb,
    v.explanation_az,
    v.time_limit_sec,
    1
FROM (VALUES
    (
        '00000000-0000-4000-8000-000000001009',
        'AZ-MATH-G6-U1-T1',
        2,
        'mcq',
        '{"promptAz":"12 və 18 ədədlərinin ƏBOB-u neçədir?","options":[{"id":"A","textAz":"3"},{"id":"B","textAz":"6"},{"id":"C","textAz":"9"},{"id":"D","textAz":"36"}]}',
        '{"correctOptionId":"B","mathExpression":"6"}',
        '12 və 18-in ən böyük ortaq böləni 6-dır.',
        30
    ),
    (
        '00000000-0000-4000-8000-000000001010',
        'AZ-MATH-G6-U1-T1',
        2,
        'mcq',
        '{"promptAz":"6 və 8 ədədlərinin ƏKOB-u neçədir?","options":[{"id":"A","textAz":"12"},{"id":"B","textAz":"16"},{"id":"C","textAz":"24"},{"id":"D","textAz":"48"}]}',
        '{"correctOptionId":"C","mathExpression":"24"}',
        '6 və 8-in ən kiçik ortaq bölünəni 24-dür.',
        30
    ),
    (
        '00000000-0000-4000-8000-000000001011',
        'AZ-MATH-G6-U2-T3',
        2,
        'mcq',
        '{"promptAz":"3/4 − 1/2 fərqi neçəyə bərabərdir?","options":[{"id":"A","textAz":"1/4"},{"id":"B","textAz":"2/2"},{"id":"C","textAz":"1/2"},{"id":"D","textAz":"2/4"}]}',
        '{"correctOptionId":"A","mathExpression":"3/4 - 1/2"}',
        '3/4 - 2/4 = 1/4 alınır.',
        35
    ),
    (
        '00000000-0000-4000-8000-000000001012',
        'AZ-MATH-G6-U3-T2',
        2,
        'mcq',
        '{"promptAz":"80 ədədinin 15%-i neçədir?","options":[{"id":"A","textAz":"10"},{"id":"B","textAz":"12"},{"id":"C","textAz":"15"},{"id":"D","textAz":"16"}]}',
        '{"correctOptionId":"B","mathExpression":"80 * 15 / 100"}',
        '80 × 15 / 100 = 12 edir.',
        35
    ),
    (
        '00000000-0000-4000-8000-000000001013',
        'AZ-MATH-G5-U4-T1',
        1,
        'mcq',
        '{"promptAz":"Tərəfləri 6 sm və 4 sm olan düzbucaqlının perimetri neçə santimetrdir?","options":[{"id":"A","textAz":"10"},{"id":"B","textAz":"20"},{"id":"C","textAz":"24"},{"id":"D","textAz":"16"}]}',
        '{"correctOptionId":"B","mathExpression":"2 * (6 + 4)"}',
        'Perimetr P = 2 × (6 + 4) = 20 sm.',
        30
    ),
    (
        '00000000-0000-4000-8000-000000001014',
        'AZ-MATH-G5-U4-T1',
        1,
        'mcq',
        '{"promptAz":"Tərəfləri 7 sm və 5 sm olan düzbucaqlının sahəsi neçə sm²-dir?","options":[{"id":"A","textAz":"12"},{"id":"B","textAz":"24"},{"id":"C","textAz":"35"},{"id":"D","textAz":"40"}]}',
        '{"correctOptionId":"C","mathExpression":"7 * 5"}',
        'Sahə S = 7 × 5 = 35 sm².',
        30
    ),
    (
        '00000000-0000-4000-8000-000000001015',
        'AZ-MATH-G6-U2-T1',
        2,
        'true_false',
        '{"promptAz":"5/10 kəsri 1/2 kəsrinə bərabərdir.","options":[{"id":"true","textAz":"Doğru"},{"id":"false","textAz":"Yanlış"}]}',
        '{"correctOptionId":"true","booleanValue":true,"mathExpression":"5/10 = 1/2"}',
        '5/10-u 5-ə ixtisar etdikdə 1/2 alınır.',
        25
    ),
    (
        '00000000-0000-4000-8000-000000001016',
        'AZ-MATH-G7-U1-T1',
        2,
        'mcq',
        '{"promptAz":"-7 + 12 ifadəsinin qiyməti neçədir?","options":[{"id":"A","textAz":"-19"},{"id":"B","textAz":"-5"},{"id":"C","textAz":"5"},{"id":"D","textAz":"19"}]}',
        '{"correctOptionId":"C","mathExpression":"-7 + 12"}',
        '12 - 7 = 5 alınır.',
        25
    )
) AS v(question_id, standard_code, difficulty, question_type, public_payload, answer_key_payload, explanation_az, time_limit_sec)
JOIN curriculum_topics ct ON ct.standard_code = v.standard_code
ON CONFLICT (question_id) DO NOTHING;

INSERT INTO question_versions (question_id, version_number, public_payload, answer_key_payload, explanation_az, edited_by_user_id, change_summary)
SELECT q.question_id, 1, q.public_payload, q.answer_key_payload, q.explanation_az, q.approved_by_user_id, 'Faza 5 ilkin yoxlanılmış sual'
FROM questions q
WHERE q.question_id::text LIKE '00000000-0000-4000-8000-00000000101%' OR q.question_id::text = '00000000-0000-4000-8000-000000001009'
ON CONFLICT (question_id, version_number) DO NOTHING;
