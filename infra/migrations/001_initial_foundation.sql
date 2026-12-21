-- EduQuest Phase 1 Foundation Migration: Core Relational Entities
-- Aligns strictly with DATABASE_SCHEMA.md (PostgreSQL 16+; uses native gen_random_uuid())

-- 1. Schools & Adult Users
CREATE TABLE IF NOT EXISTS schools (
    school_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    region_code TEXT NOT NULL,
    plan_tier TEXT NOT NULL DEFAULT 'pilot'
        CHECK (plan_tier IN ('free', 'pilot', 'school_pro')),
    external_lms_ref TEXT UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role TEXT NOT NULL CHECK (role IN ('teacher', 'parent', 'admin')),
    phone_e164 TEXT UNIQUE CHECK (phone_e164 ~ '^\+[1-9][0-9]{7,14}$'),
    email TEXT UNIQUE,
    full_name TEXT NOT NULL,
    preferred_locale TEXT NOT NULL DEFAULT 'az' CHECK (preferred_locale IN ('az', 'ru', 'en')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT users_contact_required CHECK (phone_e164 IS NOT NULL OR email IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS teacher_profiles (
    user_id UUID PRIMARY KEY REFERENCES users(user_id) ON DELETE CASCADE,
    school_id UUID REFERENCES schools(school_id) ON DELETE SET NULL,
    primary_subject TEXT NOT NULL DEFAULT 'mathematics',
    verified_teacher BOOLEAN NOT NULL DEFAULT FALSE,
    ai_daily_quota INT NOT NULL DEFAULT 50 CHECK (ai_daily_quota >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS parent_profiles (
    user_id UUID PRIMARY KEY REFERENCES users(user_id) ON DELETE CASCADE,
    monthly_report_opt_in BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Zero-PII Student Identity (No self-registration permitted)
CREATE TABLE IF NOT EXISTS student_profiles (
    student_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_tag TEXT NOT NULL UNIQUE,
    pin_hash TEXT NOT NULL,
    display_name TEXT NOT NULL CHECK (char_length(display_name) BETWEEN 2 AND 32),
    grade_level SMALLINT NOT NULL CHECK (grade_level BETWEEN 5 AND 11),
    avatar_key TEXT NOT NULL DEFAULT 'qartal_gold',
    origin_type TEXT NOT NULL CHECK (origin_type IN ('parent_code', 'class_code')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. ParentChild Relationships & Onboarding Codes
CREATE TABLE IF NOT EXISTS parent_student_links (
    parent_user_id UUID NOT NULL REFERENCES parent_profiles(user_id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES student_profiles(student_id) ON DELETE CASCADE,
    relationship TEXT NOT NULL DEFAULT 'guardian',
    consent_granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (parent_user_id, student_id)
);

CREATE TABLE IF NOT EXISTS student_invite_codes (
    invite_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code_hash TEXT NOT NULL UNIQUE,
    purpose TEXT NOT NULL CHECK (purpose IN ('parent_create_child', 'parent_claim_existing')),
    issuer_user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    target_student_id UUID REFERENCES student_profiles(student_id) ON DELETE CASCADE,
    intended_grade SMALLINT CHECK (intended_grade BETWEEN 5 AND 11),
    expires_at TIMESTAMPTZ NOT NULL,
    consumed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. TeacherClasses & ClassStudents
CREATE TABLE IF NOT EXISTS classes (
    class_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    teacher_user_id UUID NOT NULL REFERENCES teacher_profiles(user_id) ON DELETE RESTRICT,
    school_id UUID REFERENCES schools(school_id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    grade_level SMALLINT NOT NULL CHECK (grade_level BETWEEN 5 AND 11),
    subject_slug TEXT NOT NULL DEFAULT 'mathematics',
    permanent_class_code TEXT NOT NULL UNIQUE,
    is_join_locked BOOLEAN NOT NULL DEFAULT FALSE,
    archived_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS class_enrollments (
    class_id UUID NOT NULL REFERENCES classes(class_id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES student_profiles(student_id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'removed')),
    joined_via TEXT NOT NULL CHECK (joined_via IN ('class_code', 'teacher_roster')),
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (class_id, student_id)
);

-- 4. Curriculum & Questions (Quarantined AI Drafts vs Approved Bank)
CREATE TABLE IF NOT EXISTS curriculum_subjects (
    subject_slug TEXT PRIMARY KEY,
    name_az TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS curriculum_topics (
    topic_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_slug TEXT NOT NULL REFERENCES curriculum_subjects(subject_slug),
    grade_level SMALLINT NOT NULL CHECK (grade_level BETWEEN 5 AND 11),
    parent_topic_id UUID REFERENCES curriculum_topics(topic_id) ON DELETE CASCADE,
    standard_code TEXT NOT NULL UNIQUE,
    title_az TEXT NOT NULL,
    description_az TEXT,
    sort_order SMALLINT NOT NULL DEFAULT 0,
    prerequisite_topic_ids UUID[] NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS ai_question_drafts (
    draft_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    requested_by_user_id UUID NOT NULL REFERENCES teacher_profiles(user_id) ON DELETE CASCADE,
    topic_id UUID NOT NULL REFERENCES curriculum_topics(topic_id),
    difficulty SMALLINT NOT NULL CHECK (difficulty BETWEEN 1 AND 5),
    question_type TEXT NOT NULL CHECK (question_type IN ('mcq', 'numeric')),
    draft_payload JSONB NOT NULL,
    math_verifier_passed BOOLEAN NOT NULL DEFAULT FALSE,
    math_verifier_notes TEXT,
    llm_provider TEXT NOT NULL,
    prompt_version TEXT NOT NULL,
    review_status TEXT NOT NULL DEFAULT 'pending'
        CHECK (review_status IN ('pending', 'approved', 'edited_approved', 'rejected')),
    reviewed_by_user_id UUID REFERENCES users(user_id),
    reviewed_at TIMESTAMPTZ,
    rejection_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS questions (
    question_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_draft_id UUID UNIQUE REFERENCES ai_question_drafts(draft_id) ON DELETE SET NULL,
    author_user_id UUID NOT NULL REFERENCES users(user_id),
    approved_by_user_id UUID NOT NULL REFERENCES users(user_id),
    visibility_scope TEXT NOT NULL DEFAULT 'teacher_private'
        CHECK (visibility_scope IN ('teacher_private', 'school_shared', 'global_verified')),
    school_id UUID REFERENCES schools(school_id) ON DELETE SET NULL,
    topic_id UUID NOT NULL REFERENCES curriculum_topics(topic_id),
    difficulty SMALLINT NOT NULL CHECK (difficulty BETWEEN 1 AND 5),
    question_type TEXT NOT NULL CHECK (question_type IN ('mcq', 'numeric')),
    public_payload JSONB NOT NULL,
    answer_key_payload JSONB NOT NULL,
    time_limit_sec SMALLINT NOT NULL DEFAULT 45 CHECK (time_limit_sec BETWEEN 10 AND 300),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    version INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS question_sets (
    question_set_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_user_id UUID NOT NULL REFERENCES users(user_id),
    class_id UUID REFERENCES classes(class_id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    grade_level SMALLINT NOT NULL CHECK (grade_level BETWEEN 5 AND 11),
    is_archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS question_set_items (
    question_set_id UUID NOT NULL REFERENCES question_sets(question_set_id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES questions(question_id) ON DELETE RESTRICT,
    position SMALLINT NOT NULL CHECK (position >= 1),
    PRIMARY KEY (question_set_id, question_id)
);

-- 5. Rooms (Live & Solo Game Sessions) & Participants
CREATE TABLE IF NOT EXISTS game_sessions (
    session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mode TEXT NOT NULL CHECK (mode IN ('live_room', 'solo_practice', 'boss_round', 'diagnostic')),
    game_skin TEXT NOT NULL DEFAULT 'tower_defense'
        CHECK (game_skin IN ('tower_defense', 'bazaar', 'team_campaign')),
    host_teacher_id UUID REFERENCES teacher_profiles(user_id),
    class_id UUID REFERENCES classes(class_id) ON DELETE SET NULL,
    question_set_id UUID REFERENCES question_sets(question_set_id),
    room_pin TEXT,
    status TEXT NOT NULL DEFAULT 'lobby'
        CHECK (status IN ('lobby', 'active', 'boss_phase', 'completed', 'aborted')),
    config JSONB NOT NULL DEFAULT '{}',
    started_at TIMESTAMPTZ,
    ended_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS game_participants (
    session_id UUID NOT NULL REFERENCES game_sessions(session_id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES student_profiles(student_id) ON DELETE CASCADE,
    game_score INT NOT NULL DEFAULT 0 CHECK (game_score >= 0),
    xp_awarded INT NOT NULL DEFAULT 0 CHECK (xp_awarded >= 0),
    max_streak SMALLINT NOT NULL DEFAULT 0,
    boss_questions_cleared SMALLINT NOT NULL DEFAULT 0,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    PRIMARY KEY (session_id, student_id)
);

-- 6. Attempts & Deterministic TopicMastery
CREATE TABLE IF NOT EXISTS question_attempts (
    attempt_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_attempt_id UUID UNIQUE,
    student_id UUID NOT NULL REFERENCES student_profiles(student_id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES questions(question_id) ON DELETE RESTRICT,
    topic_id UUID NOT NULL REFERENCES curriculum_topics(topic_id),
    session_id UUID REFERENCES game_sessions(session_id) ON DELETE SET NULL,
    is_boss_retry BOOLEAN NOT NULL DEFAULT FALSE,
    submitted_answer JSONB NOT NULL,
    is_correct BOOLEAN NOT NULL,
    hint_used BOOLEAN NOT NULL DEFAULT FALSE,
    response_time_ms INT NOT NULL CHECK (response_time_ms >= 0 AND response_time_ms <= 600000),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS student_topic_mastery (
    student_id UUID NOT NULL REFERENCES student_profiles(student_id) ON DELETE CASCADE,
    topic_id UUID NOT NULL REFERENCES curriculum_topics(topic_id) ON DELETE CASCADE,
    attempts_count INT NOT NULL DEFAULT 0 CHECK (attempts_count >= 0),
    correct_count INT NOT NULL DEFAULT 0 CHECK (correct_count >= 0),
    mastery_score NUMERIC(5, 4) NOT NULL DEFAULT 0.0000
        CHECK (mastery_score >= 0 AND mastery_score <= 1),
    mastery_band TEXT NOT NULL DEFAULT 'insufficient_data'
        CHECK (mastery_band IN ('insufficient_data', 'needs_support', 'developing', 'proficient', 'mastered')),
    current_streak SMALLINT NOT NULL DEFAULT 0,
    last_practiced_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (student_id, topic_id)
);

CREATE TABLE IF NOT EXISTS spaced_repetition_queue (
    student_id UUID NOT NULL REFERENCES student_profiles(student_id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES questions(question_id) ON DELETE CASCADE,
    topic_id UUID NOT NULL REFERENCES curriculum_topics(topic_id),
    box_level SMALLINT NOT NULL DEFAULT 1 CHECK (box_level BETWEEN 1 AND 5),
    consecutive_correct SMALLINT NOT NULL DEFAULT 0,
    due_at TIMESTAMPTZ NOT NULL,
    last_missed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (student_id, question_id)
);

-- 7. Wallets (Non-Academic Gamification) & Missions
CREATE TABLE IF NOT EXISTS student_wallets (
    student_id UUID PRIMARY KEY REFERENCES student_profiles(student_id) ON DELETE CASCADE,
    total_xp BIGINT NOT NULL DEFAULT 0 CHECK (total_xp >= 0),
    coins_balance INT NOT NULL DEFAULT 0 CHECK (coins_balance >= 0),
    current_level SMALLINT NOT NULL DEFAULT 1 CHECK (current_level >= 1),
    daily_streak SMALLINT NOT NULL DEFAULT 0 CHECK (daily_streak >= 0),
    last_active_date DATE,
    unlocked_badges TEXT[] NOT NULL DEFAULT '{}',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS missions (
    mission_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT NOT NULL UNIQUE,
    title_az TEXT NOT NULL,
    description_az TEXT NOT NULL,
    cadence TEXT NOT NULL CHECK (cadence IN ('daily', 'weekly', 'milestone')),
    target_count SMALLINT NOT NULL CHECK (target_count >= 1),
    xp_reward INT NOT NULL DEFAULT 25 CHECK (xp_reward >= 0),
    coins_reward INT NOT NULL DEFAULT 10 CHECK (coins_reward >= 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS student_missions (
    student_mission_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES student_profiles(student_id) ON DELETE CASCADE,
    mission_id UUID NOT NULL REFERENCES missions(mission_id) ON DELETE CASCADE,
    period_key TEXT NOT NULL, -- e.g. '2026-12-21' or '2026-W52'
    progress_count SMALLINT NOT NULL DEFAULT 0 CHECK (progress_count >= 0),
    status TEXT NOT NULL DEFAULT 'in_progress'
        CHECK (status IN ('in_progress', 'completed', 'claimed')),
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (student_id, mission_id, period_key)
);

-- 8. Core Indexes
CREATE INDEX IF NOT EXISTS idx_mastery_topic_band
    ON student_topic_mastery (topic_id, mastery_band)
    INCLUDE (student_id, mastery_score, attempts_count);

CREATE INDEX IF NOT EXISTS idx_attempts_student_topic_time
    ON question_attempts (student_id, topic_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_srq_student_due
    ON spaced_repetition_queue (student_id, due_at ASC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_active_room_pin
    ON game_sessions (room_pin)
    WHERE status IN ('lobby', 'active', 'boss_phase') AND room_pin IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_questions_topic_scope
    ON questions (topic_id, difficulty, visibility_scope)
    WHERE is_active = TRUE;
