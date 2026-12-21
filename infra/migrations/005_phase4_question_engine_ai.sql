-- EduQuest Phase 4 Migration: Question Engine, Curriculum Hierarchy & AI Question Generation
-- Note: Multiplayer remains deferred to Phase 6.

-- 1. Extend subjects (keep architecture subject-agnostic)
INSERT INTO curriculum_subjects (subject_slug, name_az)
VALUES
    ('mathematics', 'Riyaziyyat'),
    ('azerbaijani', 'Azərbaycan dili')
ON CONFLICT (subject_slug) DO NOTHING;

-- 2. Extend curriculum_topics with reference transparency
ALTER TABLE curriculum_topics
    ADD COLUMN IF NOT EXISTS subtopic_az TEXT,
    ADD COLUMN IF NOT EXISTS reference_status TEXT NOT NULL DEFAULT 'initial_taxonomy';

ALTER TABLE curriculum_topics
    DROP CONSTRAINT IF EXISTS curriculum_topics_reference_status_check;

ALTER TABLE curriculum_topics
    ADD CONSTRAINT curriculum_topics_reference_status_check
        CHECK (reference_status IN ('initial_taxonomy', 'educator_verified'));

-- 3. Learning objectives table
CREATE TABLE IF NOT EXISTS learning_objectives (
    objective_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    topic_id UUID NOT NULL REFERENCES curriculum_topics(topic_id) ON DELETE CASCADE,
    title_az TEXT NOT NULL,
    source_type TEXT NOT NULL DEFAULT 'initial_taxonomy'
        CHECK (source_type IN ('initial_taxonomy', 'ai_suggested', 'educator_verified')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (topic_id, title_az)
);

-- 4. Extend ai_question_drafts for all 4 question types, statuses, and deterministic validation
ALTER TABLE ai_question_drafts
    DROP CONSTRAINT IF EXISTS ai_question_drafts_question_type_check;

ALTER TABLE ai_question_drafts
    ADD CONSTRAINT ai_question_drafts_question_type_check
        CHECK (question_type IN ('mcq', 'true_false', 'numeric', 'short_answer'));

ALTER TABLE ai_question_drafts
    DROP CONSTRAINT IF EXISTS ai_question_drafts_review_status_check;

UPDATE ai_question_drafts
SET review_status = 'pending_review'
WHERE review_status = 'pending';

ALTER TABLE ai_question_drafts
    ALTER COLUMN review_status SET DEFAULT 'pending_review';

ALTER TABLE ai_question_drafts
    ADD CONSTRAINT ai_question_drafts_review_status_check
        CHECK (review_status IN ('draft', 'pending_review', 'approved', 'edited_approved', 'rejected', 'archived'));

ALTER TABLE ai_question_drafts
    ADD COLUMN IF NOT EXISTS grade_level SMALLINT,
    ADD COLUMN IF NOT EXISTS subject_slug TEXT REFERENCES curriculum_subjects(subject_slug),
    ADD COLUMN IF NOT EXISTS subtopic_az TEXT,
    ADD COLUMN IF NOT EXISTS learning_objective_id UUID REFERENCES learning_objectives(objective_id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS validation_status TEXT NOT NULL DEFAULT 'needs_manual_review',
    ADD COLUMN IF NOT EXISTS generation_meta JSONB NOT NULL DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE ai_question_drafts
    DROP CONSTRAINT IF EXISTS ai_question_drafts_validation_status_check;

ALTER TABLE ai_question_drafts
    ADD CONSTRAINT ai_question_drafts_validation_status_check
        CHECK (validation_status IN ('valid', 'invalid', 'needs_manual_review'));

-- 5. Extend questions table for full status lifecycle, versioning & answer-key separation
ALTER TABLE questions
    DROP CONSTRAINT IF EXISTS questions_question_type_check;

ALTER TABLE questions
    ADD CONSTRAINT questions_question_type_check
        CHECK (question_type IN ('mcq', 'true_false', 'numeric', 'short_answer'));

ALTER TABLE questions
    ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'approved',
    ADD COLUMN IF NOT EXISTS subject_slug TEXT REFERENCES curriculum_subjects(subject_slug),
    ADD COLUMN IF NOT EXISTS grade_level SMALLINT,
    ADD COLUMN IF NOT EXISTS subtopic_az TEXT,
    ADD COLUMN IF NOT EXISTS learning_objective_id UUID REFERENCES learning_objectives(objective_id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS explanation_az TEXT,
    ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE questions
    DROP CONSTRAINT IF EXISTS questions_status_check;

ALTER TABLE questions
    ADD CONSTRAINT questions_status_check
        CHECK (status IN ('draft', 'pending_review', 'approved', 'rejected', 'archived'));

UPDATE questions q
SET subject_slug = ct.subject_slug,
    grade_level = ct.grade_level
FROM curriculum_topics ct
WHERE q.topic_id = ct.topic_id
  AND (q.subject_slug IS NULL OR q.grade_level IS NULL);

-- 6. Immutable question versions (preserves historical attempts interpretability)
CREATE TABLE IF NOT EXISTS question_versions (
    version_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id UUID NOT NULL REFERENCES questions(question_id) ON DELETE CASCADE,
    version_number INT NOT NULL CHECK (version_number >= 1),
    public_payload JSONB NOT NULL,
    answer_key_payload JSONB NOT NULL,
    explanation_az TEXT,
    edited_by_user_id UUID NOT NULL REFERENCES users(user_id),
    change_summary TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (question_id, version_number)
);

-- 7. Question review & approval audit trail
CREATE TABLE IF NOT EXISTS question_reviews (
    review_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    draft_id UUID REFERENCES ai_question_drafts(draft_id) ON DELETE SET NULL,
    question_id UUID REFERENCES questions(question_id) ON DELETE SET NULL,
    reviewer_user_id UUID NOT NULL REFERENCES users(user_id),
    action TEXT NOT NULL CHECK (action IN ('approved', 'edited_approved', 'rejected', 'archived', 'edited')),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Performance indexes for Question Bank & Student Delivery
CREATE INDEX IF NOT EXISTS idx_questions_bank_filters
    ON questions (status, subject_slug, grade_level, topic_id, difficulty)
    WHERE is_active = TRUE;

CREATE INDEX IF NOT EXISTS idx_ai_drafts_teacher_status
    ON ai_question_drafts (requested_by_user_id, review_status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_question_versions_qid
    ON question_versions (question_id, version_number DESC);

-- 9. Repeatable initial Azerbaijani language topics (Grades 5–8)
INSERT INTO curriculum_topics (subject_slug, grade_level, standard_code, title_az, sort_order, reference_status)
VALUES
    ('azerbaijani', 5, 'EQ-AZL-G5-T1', 'Fonetika: saitlər və samitlər', 1, 'initial_taxonomy'),
    ('azerbaijani', 5, 'EQ-AZL-G5-T2', 'Leksika: omonim, sinonim və antonimlər', 2, 'initial_taxonomy'),
    ('azerbaijani', 6, 'EQ-AZL-G6-T1', 'İsim və sifətin qrammatik xüsusiyyətləri', 1, 'initial_taxonomy'),
    ('azerbaijani', 6, 'EQ-AZL-G6-T2', 'Say və əvəzlik növləri', 2, 'initial_taxonomy'),
    ('azerbaijani', 7, 'EQ-AZL-G7-T1', 'Feil və onun şəkilləri', 1, 'initial_taxonomy'),
    ('azerbaijani', 8, 'EQ-AZL-G8-T1', 'Söz birləşmələri və cümlə üzvləri', 1, 'initial_taxonomy')
ON CONFLICT (standard_code) DO NOTHING;

-- 10. Repeatable initial learning objectives (clearly marked initial_taxonomy)
INSERT INTO learning_objectives (topic_id, title_az, source_type)
SELECT ct.topic_id, v.title_az, 'initial_taxonomy'
FROM (VALUES
    ('AZ-MATH-G5-U1-T1', 'Natural ədədlərin mərtəbə dəyərini müəyyənləşdirir'),
    ('AZ-MATH-G5-U2-T1', 'Adi kəsrləri müqayisə edir və sadə toplama aparır'),
    ('AZ-MATH-G5-U3-T1', 'Onluq kəsrlər üzərində toplama və çıxma əməllərini yerinə yetirir'),
    ('AZ-MATH-G6-U1-T1', 'İki ədədin ƏBOB və ƏKOB-unu tapır'),
    ('AZ-MATH-G6-U2-T3', 'Müxtəlif məxrəcli kəsrləri ortaq məxrəcə gətirib toplayır'),
    ('AZ-MATH-G6-U3-T2', 'Ədədin faizini və faizə görə ədədi hesablayır'),
    ('AZ-MATH-G7-U3-T1', 'Bir dəyişənli xətti tənlikləri həll edir'),
    ('AZ-MATH-G8-U1-T1', 'Sadə kvadrat tənliklərin köklərini tapır'),
    ('EQ-AZL-G5-T2', 'Sözlərin sinonim və antonimlərini fərqləndirir'),
    ('EQ-AZL-G6-T1', 'İsim və sifətin cümlədə rolunu müəyyənləşdirir')
) AS v(standard_code, title_az)
JOIN curriculum_topics ct ON ct.standard_code = v.standard_code
ON CONFLICT (topic_id, title_az) DO NOTHING;

-- 11. Disabled non-login system curator account for manually verified sample questions
INSERT INTO users (user_id, role, email, full_name, preferred_locale, is_active)
VALUES (
    '00000000-0000-4000-8000-000000000900',
    'admin',
    'curriculum-seed@eduquest.internal',
    'EduQuest Kurikulum Redaksiyası',
    'az',
    FALSE
)
ON CONFLICT (user_id) DO NOTHING;

-- 12. Repeatable manually verified sample questions (works with NO AI API key)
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
        '00000000-0000-4000-8000-000000001001',
        'AZ-MATH-G5-U1-T1',
        1,
        'mcq',
        '{"promptAz":"4 582 ədədində 5 rəqəminin mərtəbə qiyməti neçədir?","options":[{"id":"A","textAz":"5"},{"id":"B","textAz":"50"},{"id":"C","textAz":"500"},{"id":"D","textAz":"5000"}]}',
        '{"correctOptionId":"C","mathExpression":"5 * 100"}',
        '5 rəqəmi yüzlüklər mərtəbəsində yerləşdiyi üçün mərtəbə qiyməti 5 × 100 = 500-dür.',
        30
    ),
    (
        '00000000-0000-4000-8000-000000001002',
        'AZ-MATH-G5-U3-T1',
        2,
        'numeric',
        '{"promptAz":"3.4 + 2.75 ifadəsinin qiymətini tapın.","unitAz":""}',
        '{"numericValue":6.15,"tolerance":0.001,"mathExpression":"3.4 + 2.75"}',
        '3.40 + 2.75 = 6.15 alınır.',
        45
    ),
    (
        '00000000-0000-4000-8000-000000001003',
        'AZ-MATH-G6-U2-T3',
        2,
        'mcq',
        '{"promptAz":"1/2 + 1/4 cəmi neçəyə bərabərdir?","options":[{"id":"A","textAz":"2/6"},{"id":"B","textAz":"3/4"},{"id":"C","textAz":"1/6"},{"id":"D","textAz":"2/4"}]}',
        '{"correctOptionId":"B","mathExpression":"1/2 + 1/4"}',
        'Ortaq məxrəc 4-dür: 2/4 + 1/4 = 3/4.',
        45
    ),
    (
        '00000000-0000-4000-8000-000000001004',
        'AZ-MATH-G6-U3-T2',
        2,
        'numeric',
        '{"promptAz":"200 ədədinin 25%-i neçədir?","unitAz":""}',
        '{"numericValue":50,"tolerance":0.001,"mathExpression":"200 * 25 / 100"}',
        '200 × 25 / 100 = 50 edir.',
        40
    ),
    (
        '00000000-0000-4000-8000-000000001005',
        'AZ-MATH-G6-U2-T1',
        1,
        'true_false',
        '{"promptAz":"2/4 və 1/2 kəsrləri bərabər kəsrlərdir.","options":[{"id":"true","textAz":"Doğru"},{"id":"false","textAz":"Yanlış"}]}',
        '{"correctOptionId":"true","booleanValue":true,"mathExpression":"2/4 = 1/2"}',
        '2/4 kəsrinin surət və məxrəcini 2-yə bölsək 1/2 alınır, ona görə doğru ifadədir.',
        30
    ),
    (
        '00000000-0000-4000-8000-000000001006',
        'AZ-MATH-G7-U3-T1',
        3,
        'numeric',
        '{"promptAz":"3x + 5 = 20 tənliyinin kökünü tapın.","unitAz":""}',
        '{"numericValue":5,"tolerance":0.001,"mathExpression":"(20 - 5) / 3"}',
        '3x = 20 - 5 = 15, buradan x = 15 / 3 = 5 alınır.',
        60
    ),
    (
        '00000000-0000-4000-8000-000000001007',
        'AZ-MATH-G8-U1-T1',
        3,
        'numeric',
        '{"promptAz":"x² = 49 tənliyinin müsbət kökünü yazın.","unitAz":""}',
        '{"numericValue":7,"tolerance":0.001,"mathExpression":"7 * 7"}',
        '7 × 7 = 49 olduğundan müsbət kök x = 7-dir.',
        45
    ),
    (
        '00000000-0000-4000-8000-000000001008',
        'EQ-AZL-G5-T2',
        1,
        'short_answer',
        '{"promptAz":"\"Böyük\" sözünün antonimini yazın."}',
        '{"acceptedAnswers":["kiçik","Kiçik"],"caseSensitive":false}',
        '"Böyük" sözünün əks mənalısı (antonimi) "kiçik" sözüdür.',
        30
    )
) AS v(question_id, standard_code, difficulty, question_type, public_payload, answer_key_payload, explanation_az, time_limit_sec)
JOIN curriculum_topics ct ON ct.standard_code = v.standard_code
ON CONFLICT (question_id) DO NOTHING;

-- Record initial immutable version 1 for seeded sample questions
INSERT INTO question_versions (question_id, version_number, public_payload, answer_key_payload, explanation_az, edited_by_user_id, change_summary)
SELECT q.question_id, 1, q.public_payload, q.answer_key_payload, q.explanation_az, q.approved_by_user_id, 'İlkin yoxlanılmış nümunə sual'
FROM questions q
WHERE q.question_id IN (
    '00000000-0000-4000-8000-000000001001'::uuid,
    '00000000-0000-4000-8000-000000001002'::uuid,
    '00000000-0000-4000-8000-000000001003'::uuid,
    '00000000-0000-4000-8000-000000001004'::uuid,
    '00000000-0000-4000-8000-000000001005'::uuid,
    '00000000-0000-4000-8000-000000001006'::uuid,
    '00000000-0000-4000-8000-000000001007'::uuid,
    '00000000-0000-4000-8000-000000001008'::uuid
)
ON CONFLICT (question_id, version_number) DO NOTHING;
