# EduQuest — Phase 1 Final Architecture & Security Audit

> **Audit Date:** 2026-12-21
> **Scope:** Technical, security, data-integrity, and infrastructure audit of the Phase 1 codebase prior to Phase 2 implementation.
> **Audit Mode:** Read-only inspection. Zero application source files, migrations, or pitch deck assets were modified.

---

## Executive Summary

Phase 1 established a clean monorepo boundary (`@eduquest/shared`, `@eduquest/api`, `@eduquest/web`), strict TypeScript compilation, a cohesive Azerbaijani design system, and a solid initial PostgreSQL DDL baseline (`001_initial_foundation.sql`) separating AI question drafts from approved questions and academic mastery from gamification wallets.

However, a deep line-by-line audit uncovered **2 Critical**, **6 High**, **5 Medium**, and **2 Low** findings across authentication, student onboarding alignment, Drizzle/SQL schema synchronization, database transaction boundaries, and live PostgreSQL 16 verification that **must be remediated in a short Phase 1.1 hardening pass before Phase 2 begins**.

---

## 1. Authentication Architecture Audit

**Files Inspected:**
- [apps/api/src/plugins/auth-context.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/plugins/auth-context.ts)
- [apps/api/src/app.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/app.ts)
- [packages/shared/src/schemas.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/packages/shared/src/schemas.ts)
- [apps/web/src/state/auth-context.tsx](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/web/src/state/auth-context.tsx)
- [apps/web/src/routes/ProtectedRoute.tsx](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/web/src/routes/ProtectedRoute.tsx)
- [apps/web/src/services/api-client.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/web/src/services/api-client.ts)

### 1.1 Verification Matrix

| Control | Current Status | Audit Assessment |
| :--- | :--- | :--- |
| **HMAC Signature & Timing Safety** | Partial Pass | `verifyFoundationToken` ([auth-context.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/plugins/auth-context.ts#L40-L64)) recomputes `HMAC-SHA256` over `${header}.${payload}` and compares byte lengths + digests via `crypto.timingSafeEqual`. |
| **Expiration (`exp`) Check** | Vulnerable to Malformed Payload | Checks `parsed.exp < Math.floor(Date.now() / 1000)` ([auth-context.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/plugins/auth-context.ts#L60)), **but** `parsed` is cast via `as SignedTokenClaims` with zero runtime Zod validation. If `exp` is missing or non-numeric (`undefined < number` is `false` in JS), expiration silently passes. |
| **Header (`alg`), `iss`, `aud`, `iat`, `jti` Validation** | **Missing** | `header` is never decoded or checked for `alg === 'HS256'`. Claims lack `iss` (`eduquest-api`), `aud` (`eduquest-web` / `eduquest-mobile`), `iat`, `jti`, and `tokenUse` (`access` vs `room_ticket`), enabling cross-purpose token confusion if the same secret signs multiple token types. |
| **Role Authorization** | Backend Pass / Frontend Weak | Backend `requireRoles` ([auth-context.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/plugins/auth-context.ts#L77-L85)) enforces `401` and `403` correctly. Frontend `ProtectedRoute` ([ProtectedRoute.tsx](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/web/src/routes/ProtectedRoute.tsx#L26-L31)) trusts unverified JSON in `window.sessionStorage` without calling `/api/v1/auth/me`. |
| **Session Revocation Strategy** | **Missing** | No `auth_sessions` / `refresh_tokens` table or Redis revocation store exists yet. Compromised tokens or revoked child sessions remain valid until `exp`. |
| **Multi-Role Principal Model (`parent`, `student`, `teacher`)** | Partial | Supports all roles, but puts both `users.user_id` (adults) and `student_profiles.student_id` (children) into `claims.sub` without an explicit `principalType: 'adult' \| 'student'` claim. |

### 1.2 Transition Assessment: Bearer Tokens $\rightarrow$ Persistent `HttpOnly` Cookie Sessions
The current architecture **can safely transition** to `HttpOnly` cookie-backed sessions (while keeping Bearer support for future mobile apps), **provided three gaps are closed**:
1. **Frontend Fetch Credentials & Storage:** [api-client.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/web/src/services/api-client.ts#L48-L53) currently omits `credentials: 'include'`, and [auth-context.tsx](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/web/src/state/auth-context.tsx#L59-L86) persists `accessToken` in `window.sessionStorage` (exposing tokens to any XSS sink). Access tokens must move strictly to in-memory React state (or pure `HttpOnly` session cookies), with persistent refresh tokens stored exclusively in `HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth` cookies.
2. **Backend Cookie Parser & CSRF Defense:** [app.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/app.ts#L37-L40) already sets `credentials: true` on CORS, but must register `@fastify/cookie` and enforce CSRF protection on cookie-authenticated mutation routes (`SameSite=Strict` + `Origin` header verification + requiring custom header `X-Client-Type: web`).
3. **Server-Side Session Ledger:** Add an `auth_sessions` table storing `session_id`, `principal_type`, `principal_id`, `refresh_token_hash`, `expires_at`, `revoked_at`, and `device_mode` (`shared_school_device` vs `personal`).

---

## 2. Student Identity & Onboarding Audit

**Target Product Specification:**
- **Flow A (Parent-First):** Parent registration $\rightarrow$ Child profile creation $\rightarrow$ One-time **6-digit** parent code $\rightarrow$ Student account activation.
- **Flow B (Teacher-First):** Teacher permanent class code $\rightarrow$ Student account activation $\rightarrow$ Class enrollment.

### 2.1 Compliance & Gap Analysis

| Requirement | Status | Detailed Audit Finding |
| :--- | :--- | :--- |
| **Students cannot independently register** | **Pass** | No self-registration route, schema, or UI exists. `studentJoinByCodeSchema` ([schemas.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/packages/shared/src/schemas.ts#L29-L48)) requires `joinCode`, and `student_profiles.origin_type` enforces `CHECK (origin_type IN ('parent_code', 'class_code'))`. |
| **Parent-first pre-created child profile + one-time 6-digit parent code** | **FAIL (Blocks Phase 2)** | **Two mismatches:** (1) `ACCESS_CODE_REGEX` in [schemas.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/packages/shared/src/schemas.ts#L6) is `/^[A-Z0-9]{2,4}-[A-Z0-9]{4,6}$/`, which **rejects a 6-digit numeric parent code** (e.g., `482910`). (2) `student_profiles.pin_hash` in [001_initial_foundation.sql](file:///c:/Users/Kanan/Downloads/AI%20Team/infra/migrations/001_initial_foundation.sql#L49) is `NOT NULL`, preventing a Parent from creating the `student_profiles` row *before* the student enters the 6-digit activation code and chooses their PIN. |
| **Student can connect to a parent later** | **Partial** | `parent_student_links` and `student_invite_codes` (`purpose = 'parent_claim_existing'`) support post-onboarding linking, but need a 6-digit claim code schema and an authenticated student/parent link endpoint. |
| **Student can belong to multiple classes** | **Pass** | `class_enrollments` ([001_initial_foundation.sql](file:///c:/Users/Kanan/Downloads/AI%20Team/infra/migrations/001_initial_foundation.sql#L94-L101)) uses composite primary key `(class_id, student_id)`, supporting multi-class enrollment across subjects/clubs. |
| **Duplicate student accounts prevented** | **FAIL (High Risk)** | If an already-activated student (who onboarded via Parent's 6-digit code) enters a Teacher's permanent class code into `/login` $\rightarrow$ `Şagird (Kodla)` ([LoginPage.tsx](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/web/src/pages/LoginPage.tsx#L223-L267)), a naive Phase 2 handler will create a **second duplicate `student_profiles` record** instead of enrolling their existing `student_id` into `class_enrollments`. Onboarding UI & API must separate *"İlk dəfə hesab aktivləşdirirəm"* from *"Hesabım var — yeni sinfə qoşuluram"* (`POST /students/me/enroll`). |
| **Student identity not based on nickname alone** | **Pass** | Identity is anchored on `student_id` (`UUID`) and unique login handle `student_tag` (`QARTAL-4821`), never `display_name`. |
| **Student PIN does not replace parent/class-code onboarding** | **Pass** | `studentLoginSchema` ([schemas.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/packages/shared/src/schemas.ts#L50-L60)) requires a system-issued `studentTag` + `pin`, obtainable only after parent-code or class-code activation. |

---

## 3. Database Integrity Audit

**Files Inspected:**
- [infra/migrations/001_initial_foundation.sql](file:///c:/Users/Kanan/Downloads/AI%20Team/infra/migrations/001_initial_foundation.sql)
- [apps/api/src/db/schema.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/db/schema.ts)
- [apps/api/src/db/client.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/db/client.ts)
- [apps/api/src/db/migrate.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/db/migrate.ts)

### 3.1 Verified Strengths
- **Quarantine Separation:** `ai_question_drafts` ([001_initial_foundation.sql](file:///c:/Users/Kanan/Downloads/AI%20Team/infra/migrations/001_initial_foundation.sql#L121-L138)) is physically isolated from `questions` ([lines 140–157](file:///c:/Users/Kanan/Downloads/AI%20Team/infra/migrations/001_initial_foundation.sql#L140-L157)).
- **Answer-Key Separation:** `questions` splits `public_payload` and `answer_key_payload` into distinct `JSONB NOT NULL` columns.
- **Cascading & Guardianship Safety:** Deleting a `parent_profiles` row cascades to `parent_student_links` without deleting `student_profiles` (preserving school-linked student history). `classes.teacher_user_id` uses `ON DELETE RESTRICT`, preventing accidental class loss.

### 3.2 Schema Discrepancies & Integrity Gaps Before Phase 2
1. **Drizzle Schema Drift (`schema.ts` vs `001_initial_foundation.sql`):**
   - **6 SQL tables are missing from [schema.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/db/schema.ts):** `student_invite_codes`, `ai_question_drafts`, `question_sets`, `question_set_items`, `game_participants`, and `spaced_repetition_queue`.
   - **Missing columns in [schema.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/db/schema.ts):** `curriculumTopics.parentTopicId`, `curriculumTopics.prerequisiteTopicIds`, `questions.sourceDraftId`, `questions.schoolId`, and `gameSessions.questionSetId`.
   - **Missing unique constraint in [schema.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/db/schema.ts#L246-L259):** `studentMissions` omits `UNIQUE (student_id, mission_id, period_key)`.
2. **Missing Parameterized Transaction API (`DbAdapter`):**
   - [client.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/db/client.ts#L7-L15) exposes only single-query `query()` and unparameterized `execMultiStatement()`. Phase 2 onboarding and draft approval require `db.withTransaction(async (tx) => ...)` using a dedicated checked-out client (`BEGIN` / `COMMIT` / `ROLLBACK`) and `SELECT ... FOR UPDATE` on one-time invite codes.
   - In [migrate.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/db/migrate.ts#L43-L44), `execMultiStatement(fullSql)` and `INSERT INTO schema_migrations` execute in two separate calls rather than one atomic transaction, and `PGlite.exec()` in [cli-migrate.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/db/cli-migrate.ts#L15-L17) lacks explicit `BEGIN/COMMIT`.
3. **Missing PostgreSQL Constraints & Foreign-Key Indexes (Recommended `002_phase1_hardening.sql`):**
   - **Student Activation Lifecycle:** Alter `student_profiles.pin_hash` to nullable when `activation_status = 'pending_activation'`, with `CHECK ((activation_status = 'pending_activation' AND pin_hash IS NULL) OR (activation_status = 'active' AND pin_hash IS NOT NULL))`.
   - **Invite Code Target Check:** Require `target_student_id IS NOT NULL` whenever `purpose IN ('parent_activate_child', 'parent_claim_existing')`.
   - **Case-Insensitive Email Uniqueness:** `CREATE UNIQUE INDEX idx_users_email_lower ON users (lower(email)) WHERE email IS NOT NULL;`.
   - **Subject FK Integrity:** Add `REFERENCES curriculum_subjects(subject_slug)` on `classes.subject_slug` and `teacher_profiles.primary_subject`.
   - **DB-Enforced Minimum Attempt Threshold:** Add `CHECK (correct_count <= attempts_count)` and `CHECK (attempts_count >= 5 OR mastery_band = 'insufficient_data')` on `student_topic_mastery`.
   - **JSONB Answer-Leak Guard:** Add `CHECK (NOT (public_payload ?| ARRAY['correctOptionId', 'canonicalAnswer', 'solutionStepsAz']))` on `questions`.
   - **Missing Foreign-Key Indexes:** Add B-tree indexes on `classes(teacher_user_id)`, `class_enrollments(student_id)`, `parent_student_links(student_id)`, and `ai_question_drafts(requested_by_user_id, review_status)`.

---

## 4. Security & Privacy Audit

1. **Client Offline Auth Fallback & Demo Endpoint Exposure:**
   - [apps/web/src/state/auth-context.tsx](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/web/src/state/auth-context.tsx#L73-L78) catches any network error on `/auth/demo-session` and silently logs the browser into `LOCAL_FALLBACK_PRESETS[role]`. This was useful for static Phase 1 UI previewing, but **must be removed** before Phase 2 auth so failed API calls never grant an authenticated UI state.
   - `/api/v1/auth/demo-session` ([app.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/app.ts#L100-L111)) relies solely on `env.NODE_ENV === 'production'`. If a staging/pilot container launches without `NODE_ENV=production`, anyone can mint an `admin` JWT! Gate behind `NODE_ENV === 'development' && env.ENABLE_DEMO_AUTH === true` (default `false`) or remove once real login lands in Phase 2.
2. **Student PIN Hashing Strategy (Argon2id + Server Pepper + Lockout):**
   - Because a 4-digit PIN has only $10^4 = 10,000$ combinations, raw Argon2id alone can be offline-cracked in minutes if a DB dump ever leaks.
   - **Required Strategy:** Pre-pepper with `HMAC-SHA256(PIN_PEPPER, student_id + ":" + pin)` (where `PIN_PEPPER` is an environment secret separate from `JWT_SECRET` and never stored in PostgreSQL), hash the result with **Argon2id** (`memoryCost: 19456 KiB`, `timeCost: 2`, `parallelism: 1`), and track `failed_pin_attempts` + `pin_locked_until` (5 failures $\rightarrow$ 15-minute lockout, resettable by linked Parent or Teacher).
3. **OTP & 6-Digit Parent Code Storage Strategy:**
   - Store only `HMAC-SHA256(OTP_PEPPER, scope + ":" + code)`, compare via `crypto.timingSafeEqual`, enforce 5-minute TTL for SMS/Email OTPs (48-hour TTL for 6-digit parent activation codes), cap verification tries at **5 failed attempts** per code (burning the code on attempt 5), and enforce `@fastify/rate-limit` on `/api/v1/auth/*`.
4. **Child Data Minimization & JWT Payload Privacy:**
   - Database tables properly omit child phone, email, FIN, birth date, and address.
   - **Fix Needed:** Remove `displayName` and `studentTag` from unencrypted base64 JWT claims ([auth-context.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/plugins/auth-context.ts#L9-L11)); keep JWT claims strictly opaque (`sub`, `principalType`, `role`, `iss`, `aud`, `iat`, `exp`, `jti`) and return profile fields from `/api/v1/auth/me`.
5. **Logging Redaction & Security Headers:**
   - Expand Pino `redact` ([app.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/app.ts#L29)) to include `res.headers["set-cookie"]`, `req.body.joinCode`, `req.body.contact`, and `req.body.refreshToken`.
   - Replace `contentSecurityPolicy: false` ([app.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/app.ts#L33-L35)) with an explicit API CSP (`default-src 'none'; frame-ancestors 'none'`).

---

## 5. Infrastructure Verification

**Files Inspected:**
- [infra/docker/docker-compose.yml](file:///c:/Users/Kanan/Downloads/AI%20Team/infra/docker/docker-compose.yml)
- [apps/api/src/db/cli-migrate.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/db/cli-migrate.ts)
- [apps/api/src/config/env.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/config/env.ts)
- [apps/api/src/server.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/server.ts)

### 5.1 Does Embedded PostgreSQL (`PGlite`) Validate PostgreSQL 16 Readiness?
- **SQL Dialect & Catalog Compatibility:** **Yes (~90%).** `@electric-sql/pglite` executes real PostgreSQL 16 WASM catalog/DDL logic, confirming valid PG16 table syntax, `gen_random_uuid()`, `NUMERIC(5,4)`, `TIMESTAMPTZ`, `JSONB`, `INCLUDE` covering indexes, and partial unique indexes.
- **Production Readiness:** **No — cannot be claimed yet.** Embedded PGlite runs single-process/single-connection in memory and **never exercises `createPgPoolAdapter` (`pg.Pool`)**, TCP/TLS connections, concurrent connection pooling, lock contention, or multi-instance startup races. Until Docker Desktop (or a live PostgreSQL 16 instance) runs the migration and integration test suite against `createPgPoolAdapter`, external PostgreSQL 16 runtime wiring remains unverified.

### 5.2 Infrastructure & Pool Findings
1. **Unhandled `pg.Pool` Error Crash & Missing Query Timeouts:** [client.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/db/client.ts#L17-L23) creates `new pg.Pool(...)` without attaching `pool.on('error', ...)` (an idle socket drop crashes Node.js) and without setting `statement_timeout: 15_000` or `ssl` configuration for production hosts.
2. **Concurrent Migration Race:** [migrate.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/db/migrate.ts#L14-L49) does not acquire `pg_advisory_lock` before running migrations across starting container replicas.
3. **Silent Embedded Fallback Risk:** [server.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/server.ts#L10) falls back to `./.pglite-dev` whenever `DATABASE_URL` is unset (`!env.DATABASE_URL`). If a cloud container is deployed without `NODE_ENV=production` and omits `DATABASE_URL`, it would silently write data to ephemeral container disk! Require explicit `USE_EMBEDDED_PG=true` to activate PGlite; never activate it implicitly from a missing `DATABASE_URL`.
4. **Docker Compose Hardening:** [docker-compose.yml](file:///c:/Users/Kanan/Downloads/AI%20Team/infra/docker/docker-compose.yml#L10-L28) binds Postgres and Redis ports to `0.0.0.0` instead of `127.0.0.1`, and Redis lacks a `healthcheck`.

---

## 6. Consolidated Findings Register

| ID | Severity | Finding | File Reference(s) | Blocks Phase 2? | Recommended Fix |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **F-01** | **Critical** | Parent-first onboarding mismatch: `student_profiles.pin_hash` is `NOT NULL` (blocking pre-created child profiles) and `ACCESS_CODE_REGEX` rejects 6-digit numeric parent codes. | [schemas.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/packages/shared/src/schemas.ts#L6), [001_initial_foundation.sql](file:///c:/Users/Kanan/Downloads/AI%20Team/infra/migrations/001_initial_foundation.sql#L46-L78) | **Yes** | Add `activation_status` + nullable `pin_hash` (until activated) on `student_profiles`; split 6-digit parent activation code schema (`^[0-9]{6}$`) from permanent class code schema (`^[A-Z0-9]{2,4}-[A-Z0-9]{4,6}$`). |
| **F-02** | **Critical** | Frontend silent catch fallback (`LOCAL_FALLBACK_PRESETS`) + unverified `sessionStorage` auth state + `/auth/demo-session` enabled whenever `NODE_ENV !== 'production'`. | [auth-context.tsx](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/web/src/state/auth-context.tsx#L58-L88), [ProtectedRoute.tsx](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/web/src/routes/ProtectedRoute.tsx#L26-L31), [app.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/app.ts#L100-L111) | **Yes** | Remove `LOCAL_FALLBACK_PRESETS`; hydrate session via `/api/v1/auth/me` using `HttpOnly` refresh cookie + in-memory access token; gate any dev demo route behind explicit `ENABLE_DEMO_AUTH=true` in `development` only. |
| **F-03** | **High** | Custom JWT verifier lacks header `alg` check, `iss`/`aud`/`jti`/`principalType` claims, Zod payload validation (`NaN` `exp` bypass risk), and session revocation (`auth_sessions`). | [auth-context.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/plugins/auth-context.ts#L21-L64) | **Yes** | Replace custom base64/HMAC parser with `jose` (or `@fastify/jwt`), enforce `alg`, `iss`, `aud`, `principalType`, Zod claim validation, omit child PII (`displayName`) from JWT payload, and add `auth_sessions` table for refresh/revocation. |
| **F-04** | **High** | Drizzle ORM schema is out of sync with SQL migration (missing 6 tables including `student_invite_codes` & `ai_question_drafts`, plus 5 columns and 1 unique constraint). | [schema.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/db/schema.ts), [001_initial_foundation.sql](file:///c:/Users/Kanan/Downloads/AI%20Team/infra/migrations/001_initial_foundation.sql) | **Yes** | Add all 6 missing tables, missing columns, and unique constraints to `apps/api/src/db/schema.ts` and add a schema parity unit test against `information_schema.columns`. |
| **F-05** | **High** | `DbAdapter` lacks parameterized transaction support (`withTransaction`), `pg.Pool` lacks `'error'` event handler & timeouts, and `migrate.ts` lacks atomic version insert + advisory lock. | [client.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/db/client.ts#L7-L54), [migrate.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/db/migrate.ts#L36-L46) | **Yes** | Add `withTransaction(fn)` to `DbAdapter`, attach `pool.on('error')` + `statement_timeout`, wrap migration DDL + `schema_migrations` insert in a single transaction guarded by `pg_advisory_lock`. |
| **F-06** | **High** | Duplicate student account hazard when an already-activated student enters a teacher's permanent class code on `/login`. | [LoginPage.tsx](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/web/src/pages/LoginPage.tsx#L223-L267), [schemas.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/packages/shared/src/schemas.ts#L29-L48) | **Yes** | Separate first-time account activation from authenticated class enrollment (`POST /api/v1/students/me/enroll`) and cross-link parent/teacher accounts onto the same `student_id`. |
| **F-07** | **High** | Student 4-digit PIN ($10^4$ keyspace) & 6-digit OTPs require Argon2id + server-side secret pepper + brute-force lockout + `@fastify/rate-limit`. | [app.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/app.ts#L64-L97), [env.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/config/env.ts) | **Yes** | Introduce `PIN_PEPPER` and `OTP_PEPPER` secrets, hash PINs with pre-peppered Argon2id, add `failed_pin_attempts` / `pin_locked_until` on `student_profiles`, and register `@fastify/rate-limit`. |
| **F-08** | **High** | Live PostgreSQL 16 (`pg.Pool`) path has not been integration-tested (only embedded WASM PGlite was executed while Docker Desktop was stopped), and missing `DATABASE_URL` implicitly triggers embedded PGlite. | [server.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/server.ts#L10-L17), [cli-migrate.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/db/cli-migrate.ts#L34) | **No** *(Blocks Prod; run Docker PG16 check during Phase 1.1/2)* | Require explicit `USE_EMBEDDED_PG=true` (fail fast if `DATABASE_URL` is missing otherwise) and run `app.test.ts` against `postgres:16-alpine` via `createPgPoolAdapter`. |
| **F-09** | **Medium** | Missing DB constraints: case-insensitive `users.email`, `classes.subject_slug` FK, `student_topic_mastery` (`correct_count <= attempts_count` and `<5` attempts band check), and `questions.public_payload` answer-key prohibition. | [001_initial_foundation.sql](file:///c:/Users/Kanan/Downloads/AI%20Team/infra/migrations/001_initial_foundation.sql) | **Yes** *(Add in `002` before Phase 2 writes)* | Ship `002_phase1_hardening.sql` adding functional lowercase email unique index, subject FKs, mastery & invite `CHECK` constraints, and JSONB answer-leak `CHECK`. |
| **F-10** | **Medium** | Missing B-tree indexes on high-traffic foreign keys (`classes.teacher_user_id`, `class_enrollments.student_id`, `parent_student_links.student_id`, `ai_question_drafts.requested_by_user_id`). | [001_initial_foundation.sql](file:///c:/Users/Kanan/Downloads/AI%20Team/infra/migrations/001_initial_foundation.sql#L286-L303) | **No** *(Add in `002`)* | Add the 4 foreign-key indexes in `002_phase1_hardening.sql`. |
| **F-11** | **Medium** | `fetch` wrapper omits `credentials: 'include'`, blocking seamless `HttpOnly` refresh cookie rotation. | [api-client.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/web/src/services/api-client.ts#L48-L60) | **Yes** | Add `credentials: 'include'`, `@fastify/cookie`, and `Origin` + `X-Client-Type` CSRF verification middleware. |
| **F-12** | **Medium** | Helmet `contentSecurityPolicy` disabled globally; `CORS_ORIGIN` only supports a single origin string. | [app.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/app.ts#L33-L40), [env.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/config/env.ts#L8) | **No** | Set strict API CSP (`default-src 'none'; frame-ancestors 'none'`) and parse comma-separated `CORS_ORIGIN` allowlist. |
| **F-13** | **Medium** | Docker Compose binds `5432` and `6379` to `0.0.0.0` and omits Redis healthcheck. | [docker-compose.yml](file:///c:/Users/Kanan/Downloads/AI%20Team/infra/docker/docker-compose.yml#L10-L28) | **No** | Bind ports to `127.0.0.1:5432:5432` and `127.0.0.1:6379:6379`; add `redis-cli ping` healthcheck. |
| **F-14** | **Low** | Pino redaction list omits `res.headers["set-cookie"]`, `req.body.joinCode`, `req.body.contact`, and `req.body.refreshToken`. | [app.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/app.ts#L29) | **No** | Add those paths to Fastify `logger.redact`. |
| **F-15** | **Low** | No production `Dockerfile` exists yet under `infra/docker/`. | `infra/docker/` | **No** *(Phase 5)* | Add multi-stage Node 22 Alpine `Dockerfile` setting `ENV NODE_ENV=production` before cloud pilot deployment. |

---

## 7. Recommended Remediation Order (Phase 1.1 Pre-Phase-2 Patch)

Execute these steps in order **before** writing Phase 2 curriculum/AI/onboarding features:

1. **Step 1 — Database Hardening Migration (`002_phase1_hardening.sql`) & Drizzle Parity (`F-01`, `F-04`, `F-09`, `F-10`):**
   - Add `activation_status`, nullable `pin_hash` (when pending), `failed_pin_attempts`, and `pin_locked_until` to `student_profiles`.
   - Add `auth_sessions` table for refresh-token rotation and instant session revocation.
   - Add lowercase email unique index, subject FKs, mastery `<5` attempts `CHECK`, JSONB answer-key leak `CHECK`, and the 4 missing FK indexes.
   - Synchronize all missing tables and columns in `apps/api/src/db/schema.ts` + add an automated SQL-vs-Drizzle column parity test.
2. **Step 2 — Transaction & Pool Hardening (`F-05`, `F-08`, `F-13`):**
   - Implement `db.withTransaction(async (tx) => ...)` on both `createPgPoolAdapter` and `createPgliteAdapter`.
   - Make `runMigrations` atomic per file with `pg_advisory_lock`, attach `pool.on('error')` + `statement_timeout`, require explicit `USE_EMBEDDED_PG=true`, harden `docker-compose.yml` port bindings, and run tests against a live Docker `postgres:16-alpine` container.
3. **Step 3 — Onboarding Schema Alignment (`F-01`, `F-06`):**
   - Update `@eduquest/shared` schemas to distinguish **one-time 6-digit numeric parent activation/claim codes (`^[0-9]{6}$`)** from **permanent teacher class codes (`^[A-Z0-9]{2,4}-[A-Z0-9]{4,6}$`)**, and separate first-time student activation from existing-student class enrollment (`POST /api/v1/students/me/enroll`).
4. **Step 4 — JWT, Cookie Session, Rate-Limit & Hashing Hardening (`F-02`, `F-03`, `F-07`, `F-11`, `F-12`, `F-14`):**
   - Adopt `jose` (or `@fastify/jwt`) with strict `alg`, `iss`, `aud`, `principalType`, `jti`, and Zod claim validation (removing child `displayName` from JWT payloads).
   - Add `@fastify/cookie` (`HttpOnly; Secure; SameSite=Strict` refresh cookie) + CSRF `Origin`/`X-Client-Type` guard + `@fastify/rate-limit` + pre-peppered **Argon2id** PIN hashing (`PIN_PEPPER`, `OTP_PEPPER`).
   - Update frontend `api-client.ts` (`credentials: 'include'`) and `auth-context.tsx` (in-memory access token + `/api/v1/auth/me` boot hydration, removing `LOCAL_FALLBACK_PRESETS`).

---

## 8. Final Audit Decision & Phase 1.1 Remediation Addendum

**Initial Audit Decision (Pre-Patch):** `C. Phase 2 blocked until critical fixes are completed.`

### Phase 1.1 Remediation Verification (Completed 2026-12-21)
All 15 findings (`F-01` through `F-15`) were remediated and verified against a live Docker **PostgreSQL 16 (`postgres:16-alpine` on `127.0.0.1:5435`)** and **Redis 7 (`redis:7-alpine` on `127.0.0.1:6381`)** environment:
- **Database & Migrations (`F-01`, `F-04`, `F-05`, `F-08`, `F-09`, `F-10`):** Added [002_phase1_hardening.sql](file:///c:/Users/Kanan/Downloads/AI%20Team/infra/migrations/002_phase1_hardening.sql), achieved 100% automated Drizzle-vs-SQL table/column parity in [schema.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/db/schema.ts), added `withTransaction` + `pg_advisory_xact_lock` in [migrate.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/db/migrate.ts) and [client.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/db/client.ts), and removed implicit PGlite fallback when `DATABASE_URL` is omitted.
- **Auth, Cookies, PINs & Privacy (`F-02`, `F-03`, `F-06`, `F-07`, `F-11`, `F-12`, `F-14`):** Replaced custom JWT parsing with `jose` (`alg`, `iss`, `aud`, `jti`, `principalType`, zero child PII in JWT claims) in [auth-context.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/plugins/auth-context.ts), added revocable `auth_sessions` + `HttpOnly; SameSite=Strict` refresh cookie rotation + `X-Client-Type`/`Origin` CSRF checks, added pre-peppered **Argon2id** (`19 MiB, t=2, p=1`) PIN hashing in [crypto.ts](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/api/src/security/crypto.ts), removed `LOCAL_FALLBACK_PRESETS` and `sessionStorage` token persistence in [auth-context.tsx](file:///c:/Users/Kanan/Downloads/AI%20Team/apps/web/src/state/auth-context.tsx), and enabled both 6-digit parent activation codes (`^[0-9]{6}$`) and separate existing-student class enrollment (`POST /api/v1/students/me/enroll`).
- **Infrastructure (`F-13`, `F-15`):** Bound Docker ports strictly to `127.0.0.1`, added Redis healthchecks in [docker-compose.yml](file:///c:/Users/Kanan/Downloads/AI%20Team/infra/docker/docker-compose.yml), and added a multi-stage production [Dockerfile](file:///c:/Users/Kanan/Downloads/AI%20Team/infra/docker/Dockerfile).

**Updated Post-Remediation Gate Status: `A. Approved for Phase 2.`** (Awaiting explicit user approval before starting Phase 2.)
