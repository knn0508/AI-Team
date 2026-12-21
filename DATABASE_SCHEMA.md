# EduQuest — Database Schema & Persistence Architecture

## 1. Data Modeling Principles

> **Phase 2 Authentication Update (2026-12-21):** **EduQuest does not use OTP for parent, teacher, or student authentication.** All three roles authenticate with **email + password** (Argon2id) backed by revocable `HttpOnly` cookie sessions (`auth_sessions`). Migration `003_phase2_email_password_auth.sql` adds `users.password_hash`, `users.terms_accepted_at`, extends `users.role` to include `'student'`, adds `student_profiles.user_id` (1:1 link to `users`), adds `student_invite_codes.status` / `label_hint` / `consumed_by_student_id`, and adds `classes.invite_code_hash` so raw invitation codes are never queried or stored in plaintext.

1. **PostgreSQL 16+ as Single Relational Source of Truth:** Enforces multi-role guardianship (`Parent <-> Student <-> Class <-> Teacher`), curriculum integrity, and financial/audit consistency via foreign keys and `CHECK` constraints.
2. **Data Minimization for Minors:** The `student_profiles` table stores **zero mandatory PII** (no student phone number, email, national FIN/ID, home address, or birth date—only `display_name`, `grade_level`, non-identifying `student_tag`, `avatar_key`, and hashed PIN).
3. **Quarantine Between AI Drafts and Approved Questions:** `ai_question_drafts` and `questions` are separate tables. A draft must be explicitly approved by a `teacher` or `admin` to create an immutable versioned record in `questions`.
4. **Separation of Gamification from Academic Mastery:**
   - `student_gamification` & `game_participants` store XP, coins, tower skins, match points, and win streaks.
   - `question_attempts` & `student_topic_mastery` store verified pedagogical performance and deterministic mastery scores (`NUMERIC(5,4)` in $[0, 1]$).
5. **PostgreSQL Native Best Practices:**
   - `UUID` primary keys (`gen_random_uuid()`) prevent enumerable ID scraping (`/students/1`, `/students/2`).
   - `TIMESTAMPTZ` everywhere (stored in UTC, rendered in `Asia/Baku` `UTC+04:00`).
   - `JSONB` reserved strictly for structured polymorphic question bodies and explanation blocks, paired with server-side Zod validation before write.

---

## 2. Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o| TEACHER_PROFILES : "has role profile"
    USERS ||--o| PARENT_PROFILES : "has role profile"
    SCHOOLS ||--o{ TEACHER_PROFILES : "employs (optional for free tier)"
    SCHOOLS ||--o{ CLASSES : "hosts"

    PARENT_PROFILES ||--o{ PARENT_STUDENT_LINKS : "guards"
    STUDENT_PROFILES ||--o{ PARENT_STUDENT_LINKS : "linked to"

    TEACHER_PROFILES ||--o{ CLASSES : "teaches"
    CLASSES ||--o{ CLASS_ENROLLMENTS : "rosters"
    STUDENT_PROFILES ||--o{ CLASS_ENROLLMENTS : "enrolled in"

    CURRICULUM_SUBJECTS ||--o{ CURRICULUM_TOPICS : "contains"
    CURRICULUM_TOPICS ||--o{ CURRICULUM_TOPICS : "parent_topic_id"

    CURRICULUM_TOPICS ||--o{ AI_QUESTION_DRAFTS : "targets"
    TEACHER_PROFILES ||--o{ AI_QUESTION_DRAFTS : "requests / reviews"
    AI_QUESTION_DRAFTS ||--o| QUESTIONS : "approved into"
    CURRICULUM_TOPICS ||--o{ QUESTIONS : "categorizes"

    TEACHER_PROFILES ||--o{ QUESTION_SETS : "curates"
    QUESTION_SETS ||--o{ QUESTION_SET_ITEMS : "orders"
    QUESTIONS ||--o{ QUESTION_SET_ITEMS : "included in"

    QUESTION_SETS ||--o{ GAME_SESSIONS : "played in"
    CLASSES ||--o{ GAME_SESSIONS : "assigned to"
    GAME_SESSIONS ||--o{ GAME_PARTICIPANTS : "joined by"
    STUDENT_PROFILES ||--o{ GAME_PARTICIPANTS : "plays as"

    STUDENT_PROFILES ||--o{ QUESTION_ATTEMPTS : "submits"
    QUESTIONS ||--o{ QUESTION_ATTEMPTS : "answered"
    GAME_SESSIONS ||--o{ QUESTION_ATTEMPTS : "recorded during"

    STUDENT_PROFILES ||--o{ STUDENT_TOPIC_MASTERY : "tracks"
    CURRICULUM_TOPICS ||--o{ STUDENT_TOPIC_MASTERY : "measured on"
    STUDENT_PROFILES ||--o{ SPACED_REPETITION_QUEUE : "boss round backlog"
    QUESTIONS ||--o{ SPACED_REPETITION_QUEUE : "scheduled item"

    STUDENT_PROFILES ||--|| STUDENT_GAMIFICATION : "owns wallet"
    STUDENT_PROFILES ||--o{ LEARNING_ROADMAPS : "receives"
```

---

## 3. Core PostgreSQL DDL Specification

### 3.1 Adult Identity, Schools & Student Profiles

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE schools (
    school_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    region_code TEXT NOT NULL, -- e.g., 'BAKU', 'GANJA', 'SUMQAYIT'
    plan_tier TEXT NOT NULL DEFAULT 'pilot'
        CHECK (plan_tier IN ('free', 'pilot', 'school_pro')),
    external_lms_ref TEXT UNIQUE, -- Future integration hook for Reqemsal Mekteb
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Verified Adult Accounts ONLY (Teachers, Parents, Admins)
CREATE TABLE users (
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

CREATE TABLE teacher_profiles (
    user_id UUID PRIMARY KEY REFERENCES users(user_id) ON DELETE CASCADE,
    school_id UUID REFERENCES schools(school_id) ON DELETE SET NULL,
    primary_subject TEXT NOT NULL DEFAULT 'mathematics',
    verified_teacher BOOLEAN NOT NULL DEFAULT FALSE,
    ai_daily_quota INT NOT NULL DEFAULT 50 CHECK (ai_daily_quota >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE parent_profiles (
    user_id UUID PRIMARY KEY REFERENCES users(user_id) ON DELETE CASCADE,
    monthly_report_opt_in BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Student accounts hold NO direct contact PII and cannot self-register
CREATE TABLE student_profiles (
    student_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_tag TEXT NOT NULL UNIQUE, -- Memorable login handle, e.g., 'QARTAL-4821'
    pin_hash TEXT NOT NULL,           -- Argon2id hash of 4-6 digit student PIN
    display_name TEXT NOT NULL CHECK (char_length(display_name) BETWEEN 2 AND 32),
    grade_level SMALLINT NOT NULL CHECK (grade_level BETWEEN 5 AND 11),
    avatar_key TEXT NOT NULL DEFAULT 'fox_default',
    origin_type TEXT NOT NULL CHECK (origin_type IN ('parent_code', 'class_code')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 3.2 Onboarding Codes, Guardianship & Class Enrollments

```sql
CREATE TABLE parent_student_links (
    parent_user_id UUID NOT NULL REFERENCES parent_profiles(user_id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES student_profiles(student_id) ON DELETE CASCADE,
    relationship TEXT NOT NULL DEFAULT 'guardian',
    consent_granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (parent_user_id, student_id)
);

CREATE TABLE classes (
    class_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    teacher_user_id UUID NOT NULL REFERENCES teacher_profiles(user_id) ON DELETE RESTRICT,
    school_id UUID REFERENCES schools(school_id) ON DELETE SET NULL,
    name TEXT NOT NULL, -- e.g., '6A Riyaziyyat'
    grade_level SMALLINT NOT NULL CHECK (grade_level BETWEEN 5 AND 11),
    subject_slug TEXT NOT NULL DEFAULT 'mathematics',
    -- Permanent class code; teacher can rotate/lock if leaked outside class
    permanent_class_code TEXT NOT NULL UNIQUE,
    is_join_locked BOOLEAN NOT NULL DEFAULT FALSE,
    archived_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE class_enrollments (
    class_id UUID NOT NULL REFERENCES classes(class_id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES student_profiles(student_id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'removed')),
    joined_via TEXT NOT NULL CHECK (joined_via IN ('class_code', 'teacher_roster')),
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (class_id, student_id)
);

-- Short-lived one-time codes for Parent->Child creation OR Teacher->Parent guardianship claim
CREATE TABLE student_invite_codes (
    invite_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code_hash TEXT NOT NULL UNIQUE, -- SHA-256 of 8-char uppercase alphanumeric code
    purpose TEXT NOT NULL CHECK (purpose IN ('parent_create_child', 'parent_claim_existing')),
    issuer_user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    target_student_id UUID REFERENCES student_profiles(student_id) ON DELETE CASCADE,
    intended_grade SMALLINT CHECK (intended_grade BETWEEN 5 AND 11),
    expires_at TIMESTAMPTZ NOT NULL,
    consumed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 3.3 Curriculum Taxonomy, AI Quarantine & Approved Question Bank

```sql
CREATE TABLE curriculum_subjects (
    subject_slug TEXT PRIMARY KEY, -- 'mathematics'
    name_az TEXT NOT NULL          -- 'Riyaziyyat'
);

CREATE TABLE curriculum_topics (
    topic_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_slug TEXT NOT NULL REFERENCES curriculum_subjects(subject_slug),
    grade_level SMALLINT NOT NULL CHECK (grade_level BETWEEN 5 AND 11),
    parent_topic_id UUID REFERENCES curriculum_topics(topic_id) ON DELETE CASCADE,
    standard_code TEXT NOT NULL UNIQUE, -- e.g., 'AZ-MATH-G6-U2-T3'
    title_az TEXT NOT NULL,             -- e.g., 'Adi kəsrlərin vurulması'
    description_az TEXT,
    sort_order SMALLINT NOT NULL DEFAULT 0,
    prerequisite_topic_ids UUID[] NOT NULL DEFAULT '{}'
);

-- QUARANTINE TABLE: Never queried by student gameplay endpoints
CREATE TABLE ai_question_drafts (
    draft_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    requested_by_user_id UUID NOT NULL REFERENCES teacher_profiles(user_id) ON DELETE CASCADE,
    topic_id UUID NOT NULL REFERENCES curriculum_topics(topic_id),
    difficulty SMALLINT NOT NULL CHECK (difficulty BETWEEN 1 AND 5),
    question_type TEXT NOT NULL CHECK (question_type IN ('mcq', 'numeric')),
    draft_payload JSONB NOT NULL,      -- Full stem, options, proposed answer, explanation
    math_verifier_passed BOOLEAN NOT NULL DEFAULT FALSE,
    math_verifier_notes TEXT,
    llm_provider TEXT NOT NULL,        -- e.g., 'gemini-2.5-flash'
    prompt_version TEXT NOT NULL,      -- e.g., 'math-az-v1.2'
    review_status TEXT NOT NULL DEFAULT 'pending'
        CHECK (review_status IN ('pending', 'approved', 'edited_approved', 'rejected')),
    reviewed_by_user_id UUID REFERENCES users(user_id),
    reviewed_at TIMESTAMPTZ,
    rejection_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- APPROVED BANK: Only teacher-approved or admin-verified items enter here
CREATE TABLE questions (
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
    -- PUBLIC PAYLOAD: Safe to serialize to clients during active round (stem_az, stem_latex, options[{id, text, latex}], diagram_url, hint_az)
    public_payload JSONB NOT NULL,
    -- SECRET PAYLOAD: NEVER serialized before submission lock (correct_option_id, canonical_numeric, tolerance, solution_steps_az)
    answer_key_payload JSONB NOT NULL,
    time_limit_sec SMALLINT NOT NULL DEFAULT 45 CHECK (time_limit_sec BETWEEN 10 AND 300),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    version INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE question_sets (
    question_set_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_user_id UUID NOT NULL REFERENCES users(user_id),
    class_id UUID REFERENCES classes(class_id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    grade_level SMALLINT NOT NULL CHECK (grade_level BETWEEN 5 AND 11),
    is_archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE question_set_items (
    question_set_id UUID NOT NULL REFERENCES question_sets(question_set_id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES questions(question_id) ON DELETE RESTRICT,
    position SMALLINT NOT NULL CHECK (position >= 1),
    PRIMARY KEY (question_set_id, question_id)
);
```

### 3.4 Game Sessions, Verified Attempts & Deterministic Academic Mastery

```sql
CREATE TABLE game_sessions (
    session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mode TEXT NOT NULL CHECK (mode IN ('live_room', 'solo_practice', 'boss_round', 'diagnostic')),
    game_skin TEXT NOT NULL DEFAULT 'tower_defense'
        CHECK (game_skin IN ('tower_defense', 'bazaar', 'team_campaign')),
    host_teacher_id UUID REFERENCES teacher_profiles(user_id),
    class_id UUID REFERENCES classes(class_id) ON DELETE SET NULL,
    question_set_id UUID REFERENCES question_sets(question_set_id),
    room_pin TEXT, -- 6-digit PIN while status IN ('lobby', 'active'), cleared or ignored after end
    status TEXT NOT NULL DEFAULT 'lobby'
        CHECK (status IN ('lobby', 'active', 'boss_phase', 'completed', 'aborted')),
    config JSONB NOT NULL DEFAULT '{}',
    started_at TIMESTAMPTZ,
    ended_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE game_participants (
    session_id UUID NOT NULL REFERENCES game_sessions(session_id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES student_profiles(student_id) ON DELETE CASCADE,
    -- Game-only metrics (isolated from academic mastery)
    game_score INT NOT NULL DEFAULT 0 CHECK (game_score >= 0),
    xp_awarded INT NOT NULL DEFAULT 0 CHECK (xp_awarded >= 0),
    max_streak SMALLINT NOT NULL DEFAULT 0,
    boss_questions_cleared SMALLINT NOT NULL DEFAULT 0,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    PRIMARY KEY (session_id, student_id)
);

-- Immutable pedagogical ledger (partition-ready by created_at)
CREATE TABLE question_attempts (
    attempt_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_attempt_id UUID UNIQUE, -- Idempotency key for flaky mobile retries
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

-- Deterministically computed by backend mastery service
CREATE TABLE student_topic_mastery (
    student_id UUID NOT NULL REFERENCES student_profiles(student_id) ON DELETE CASCADE,
    topic_id UUID NOT NULL REFERENCES curriculum_topics(topic_id) ON DELETE CASCADE,
    attempts_count INT NOT NULL DEFAULT 0 CHECK (attempts_count >= 0),
    correct_count INT NOT NULL DEFAULT 0 CHECK (correct_count >= 0),
    -- 0.0000 to 1.0000; NULL or 'insufficient_data' band until attempts_count >= 5
    mastery_score NUMERIC(5, 4) NOT NULL DEFAULT 0.0000
        CHECK (mastery_score >= 0 AND mastery_score <= 1),
    mastery_band TEXT NOT NULL DEFAULT 'insufficient_data'
        CHECK (mastery_band IN ('insufficient_data', 'needs_support', 'developing', 'proficient', 'mastered')),
    current_streak SMALLINT NOT NULL DEFAULT 0,
    last_practiced_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (student_id, topic_id)
);

-- Feeds the "Boss Round" spaced-repetition mechanic
CREATE TABLE spaced_repetition_queue (
    student_id UUID NOT NULL REFERENCES student_profiles(student_id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES questions(question_id) ON DELETE CASCADE,
    topic_id UUID NOT NULL REFERENCES curriculum_topics(topic_id),
    box_level SMALLINT NOT NULL DEFAULT 1 CHECK (box_level BETWEEN 1 AND 5), -- Leitner intervals
    consecutive_correct SMALLINT NOT NULL DEFAULT 0,
    due_at TIMESTAMPTZ NOT NULL,
    last_missed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (student_id, question_id)
);
```

### 3.5 Non-Academic Gamification, Roadmaps & Anonymized Insights

```sql
CREATE TABLE student_gamification (
    student_id UUID PRIMARY KEY REFERENCES student_profiles(student_id) ON DELETE CASCADE,
    total_xp BIGINT NOT NULL DEFAULT 0 CHECK (total_xp >= 0),
    current_level SMALLINT NOT NULL DEFAULT 1 CHECK (current_level >= 1),
    daily_streak SMALLINT NOT NULL DEFAULT 0,
    last_active_date DATE,
    unlocked_badges TEXT[] NOT NULL DEFAULT '{}',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE learning_roadmaps (
    roadmap_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES student_profiles(student_id) ON DELETE CASCADE,
    generated_week DATE NOT NULL,
    -- Ordered list of {topic_id, reason_code, target_questions, completed_questions}
    steps_payload JSONB NOT NULL,
    narrative_az TEXT, -- Optional AI-phrased encouragement from anonymized stats
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (student_id, generated_week)
);
```

---

## 4. Indexing, Scaling & Redis Keyspace Design

### 4.1 Critical PostgreSQL Indexes

```sql
-- Fast class weak-topic dashboard aggregation
CREATE INDEX idx_mastery_topic_band
    ON student_topic_mastery (topic_id, mastery_band)
    INCLUDE (student_id, mastery_score, attempts_count);

-- Fast student attempt history & spaced-repetition Boss Round fetch
CREATE INDEX idx_attempts_student_topic_time
    ON question_attempts (student_id, topic_id, created_at DESC);

CREATE INDEX idx_srq_student_due
    ON spaced_repetition_queue (student_id, due_at ASC);

-- Active live room PIN lookup
CREATE UNIQUE INDEX idx_active_room_pin
    ON game_sessions (room_pin)
    WHERE status IN ('lobby', 'active', 'boss_phase') AND room_pin IS NOT NULL;

-- Teacher question bank filtering
CREATE INDEX idx_questions_topic_scope
    ON questions (topic_id, difficulty, visibility_scope)
    WHERE is_active = TRUE;
```

### 4.2 Future Partitioning Threshold
`question_attempts` is the fastest-growing table (~30 questions × 100,000 students × 15 sessions/month = 45M rows/month at national scale). For MVP (< 5M rows), a single table avoids premature operational complexity (`shortcut: unpartitioned question_attempts table, convert to monthly RANGE partitioning on created_at before exceeding 10M rows`).

### 4.3 Redis 7 Keyspaces (Ephemeral & Real-Time State)

| Key Pattern | Structure | TTL | Purpose |
| :--- | :--- | :--- | :--- |
| `otp:challenge:{target_hash}` | Hash (`code_hash`, `attempts`, `expires`) | `300s` | Adult phone/email OTP verification |
| `rl:{route}:{actor_key}` | Counter | `60s` | Sliding-window rate limiting |
| `room:pin:{6_digit_pin}` | String (`session_id`) | `7200s` | $O(1)$ student room PIN lookup |
| `room:state:{session_id}` | Hash (phase, current_q_idx, timer_end_ms) | `7200s` | Authoritative live room clock & phase |
| `room:players:{session_id}` | Hash (`student_id -> JSON snapshot`) | `7200s` | Live tower HP, streak, connection presence |
| `room:missed:{session_id}:{student_id}` | Set (`question_id`) | `7200s` | Tracks in-session misses to trigger end-of-match **Boss Round** |
| `bull:ai-tasks:*` | BullMQ Streams/Hashes | Managed | Async AI question drafting & monthly insight jobs |
