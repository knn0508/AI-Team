-- EduQuest Phase 1.1 Hardening Migration
-- Remediates audit findings F-01, F-03, F-07, F-09, and F-10 from PHASE_1_FINAL_AUDIT.md

-- 1. Pre-created Child Profile Activation & PIN Brute-Force Lockout (F-01, F-07)
ALTER TABLE student_profiles
    ALTER COLUMN pin_hash DROP NOT NULL;

ALTER TABLE student_profiles
    ADD COLUMN IF NOT EXISTS activation_status TEXT NOT NULL DEFAULT 'active'
        CHECK (activation_status IN ('pending_activation', 'active')),
    ADD COLUMN IF NOT EXISTS failed_pin_attempts SMALLINT NOT NULL DEFAULT 0
        CHECK (failed_pin_attempts >= 0),
    ADD COLUMN IF NOT EXISTS pin_locked_until TIMESTAMPTZ;

ALTER TABLE student_profiles
    DROP CONSTRAINT IF EXISTS chk_student_activation_pin;

ALTER TABLE student_profiles
    ADD CONSTRAINT chk_student_activation_pin CHECK (
        (activation_status = 'pending_activation' AND pin_hash IS NULL)
        OR (activation_status = 'active' AND pin_hash IS NOT NULL)
    );

-- 2. Student Invite / 6-Digit Parent Activation Code Integrity (F-01, F-07)
ALTER TABLE student_invite_codes
    DROP CONSTRAINT IF EXISTS student_invite_codes_purpose_check;

ALTER TABLE student_invite_codes
    ADD COLUMN IF NOT EXISTS failed_attempts SMALLINT NOT NULL DEFAULT 0
        CHECK (failed_attempts >= 0);

ALTER TABLE student_invite_codes
    ADD CONSTRAINT student_invite_codes_purpose_check
        CHECK (purpose IN ('parent_activate_child', 'parent_create_child', 'parent_claim_existing'));

ALTER TABLE student_invite_codes
    DROP CONSTRAINT IF EXISTS chk_invite_target_required;

ALTER TABLE student_invite_codes
    ADD CONSTRAINT chk_invite_target_required
        CHECK (purpose = 'parent_create_child' OR target_student_id IS NOT NULL);

-- 3. Revocable Auth Sessions Ledger for HttpOnly Refresh Rotation & Logout (F-03, F-11)
CREATE TABLE IF NOT EXISTS auth_sessions (
    session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    principal_type TEXT NOT NULL CHECK (principal_type IN ('adult', 'student')),
    principal_id UUID NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('student', 'parent', 'teacher', 'admin')),
    refresh_token_hash TEXT NOT NULL UNIQUE,
    device_mode TEXT NOT NULL DEFAULT 'personal'
        CHECK (device_mode IN ('personal', 'shared_school')),
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_auth_sessions_active_principal
    ON auth_sessions (principal_type, principal_id)
    WHERE revoked_at IS NULL;

-- 4. Case-Insensitive Adult Email Uniqueness & Subject Referential Integrity (F-09)
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower
    ON users (lower(email))
    WHERE email IS NOT NULL;

INSERT INTO curriculum_subjects (subject_slug, name_az)
VALUES ('mathematics', 'Riyaziyyat')
ON CONFLICT (subject_slug) DO NOTHING;

ALTER TABLE teacher_profiles
    DROP CONSTRAINT IF EXISTS fk_teacher_primary_subject;

ALTER TABLE teacher_profiles
    ADD CONSTRAINT fk_teacher_primary_subject
        FOREIGN KEY (primary_subject) REFERENCES curriculum_subjects(subject_slug);

ALTER TABLE classes
    DROP CONSTRAINT IF EXISTS fk_classes_subject_slug;

ALTER TABLE classes
    ADD CONSTRAINT fk_classes_subject_slug
        FOREIGN KEY (subject_slug) REFERENCES curriculum_subjects(subject_slug);

-- 5. Mastery Minimum-Attempt Band Guard, Answer-Key Leak Guard & Session Checks (F-09)
ALTER TABLE student_topic_mastery
    DROP CONSTRAINT IF EXISTS chk_mastery_correct_lte_attempts,
    DROP CONSTRAINT IF EXISTS chk_mastery_min_attempts_band;

ALTER TABLE student_topic_mastery
    ADD CONSTRAINT chk_mastery_correct_lte_attempts
        CHECK (correct_count <= attempts_count),
    ADD CONSTRAINT chk_mastery_min_attempts_band
        CHECK (attempts_count >= 5 OR mastery_band = 'insufficient_data');

ALTER TABLE questions
    DROP CONSTRAINT IF EXISTS chk_public_payload_no_answer_leak;

ALTER TABLE questions
    ADD CONSTRAINT chk_public_payload_no_answer_leak
        CHECK (NOT (public_payload ?| ARRAY['correctOptionId', 'canonicalAnswer', 'canonicalNumeric', 'solutionStepsAz']));

ALTER TABLE game_sessions
    DROP CONSTRAINT IF EXISTS chk_session_end_after_start;

ALTER TABLE game_sessions
    ADD CONSTRAINT chk_session_end_after_start
        CHECK (ended_at IS NULL OR started_at IS NULL OR ended_at >= started_at);

-- 6. High-Traffic Foreign-Key Indexes (F-10)
CREATE INDEX IF NOT EXISTS idx_classes_teacher
    ON classes (teacher_user_id);

CREATE INDEX IF NOT EXISTS idx_enrollments_student
    ON class_enrollments (student_id);

CREATE INDEX IF NOT EXISTS idx_parent_links_student
    ON parent_student_links (student_id);

CREATE INDEX IF NOT EXISTS idx_ai_drafts_teacher_status
    ON ai_question_drafts (requested_by_user_id, review_status);
