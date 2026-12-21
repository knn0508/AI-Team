-- EduQuest Phase 2 Migration: Email + Password Authentication & Secure Invitation Onboarding
-- Decision: No OTP for parent, teacher, or student authentication. All roles use email + password.
-- Student invitation codes are required ONLY during registration and stored cryptographically hashed.

-- 1. Extend users table for unified email + password auth across all roles (parent, teacher, student, admin)
ALTER TABLE users
    DROP CONSTRAINT IF EXISTS users_role_check;

ALTER TABLE users
    ADD CONSTRAINT users_role_check
        CHECK (role IN ('teacher', 'parent', 'student', 'admin'));

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS password_hash TEXT,
    ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMPTZ;

-- 2. Link student_profiles 1:1 to users for email + password login
ALTER TABLE student_profiles
    ADD COLUMN IF NOT EXISTS user_id UUID UNIQUE REFERENCES users(user_id) ON DELETE CASCADE;

-- 3. Extend student_invite_codes with lifecycle status & consumption tracking (hash-only storage)
ALTER TABLE student_invite_codes
    ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'consumed', 'revoked', 'expired')),
    ADD COLUMN IF NOT EXISTS label_hint TEXT,
    ADD COLUMN IF NOT EXISTS consumed_by_student_id UUID REFERENCES student_profiles(student_id) ON DELETE SET NULL;

ALTER TABLE student_invite_codes
    DROP CONSTRAINT IF EXISTS student_invite_codes_purpose_check;

ALTER TABLE student_invite_codes
    ADD CONSTRAINT student_invite_codes_purpose_check
        CHECK (purpose IN ('parent_create_child', 'parent_activate_child', 'parent_claim_existing', 'teacher_class_invite'));

ALTER TABLE student_invite_codes
    DROP CONSTRAINT IF EXISTS chk_invite_target_required;

ALTER TABLE student_invite_codes
    ADD CONSTRAINT chk_invite_target_required
        CHECK (purpose IN ('parent_create_child', 'teacher_class_invite') OR target_student_id IS NOT NULL);

CREATE INDEX IF NOT EXISTS idx_student_invite_codes_issuer_status
    ON student_invite_codes (issuer_user_id, status, expires_at DESC);

-- 4. Hash-based lookup column for teacher class invitation codes
-- (Allows validating student-submitted class codes via cryptographic HMAC hash without querying raw codes)
ALTER TABLE classes
    ADD COLUMN IF NOT EXISTS invite_code_hash TEXT UNIQUE;
