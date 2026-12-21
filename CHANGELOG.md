# EduQuest — Changelog

## [0.2.0] — 2026-12-21 (Phase 2: Email+Password Auth & Student Onboarding)
### Added
- Migration `003_phase2_email_password_auth.sql` adding `users.password_hash`, `users.terms_accepted_at`, unified `users.role` (`parent`, `teacher`, `student`, `admin`), `student_profiles.user_id`, `student_invite_codes.status`/`label_hint`/`consumed_by_student_id`, and `classes.invite_code_hash`.
- Unified Argon2id password hashing and HMAC-peppered invitation code utilities (`apps/api/src/security/crypto.ts`).
- Backend authentication & invitation service (`apps/api/src/services/auth-service.ts`) with constant-time dummy hash check against email enumeration.
- REST endpoints: `/auth/register/parent`, `/auth/register/teacher`, `/auth/register/student`, `/auth/invitations/validate`, `/auth/login`, `/auth/logout`, `/auth/token/refresh`, `/auth/me`, `/parent/invitations`, `/parent/invitations/:inviteId/revoke`, `/parent/children`, `/teacher/classes`, `/student/profile`, `/student/enroll`.
- Pure `HttpOnly` cookie sessions (`eq_access`, `eq_refresh`) with zero tokens exposed in API JSON responses.
- Idempotent development demo seed (`npm run db:seed:demo` / `npm run db:reset:demo`).
- Frontend pages: `/register/parent`, `/register/teacher`, `/register/student`, `/unauthorized`, updated `/login`, reusable `PasswordInput`, real Parent invitation management, real Teacher class-code creation, and real Student self profile/enrollment.

### Changed
- **Authentication policy:** Removed OTP auth routes in favor of email + password across all roles.
- `AuthContext` now hydrates strictly via `GET /api/v1/auth/me` with silent `HttpOnly` refresh fallback and zero browser storage tokens.

## [0.1.2] — 2026-12-21 (Cinematic 3D Landing Page)
### Added
- Three.js + GSAP ScrollTrigger 7-scene Azerbaijani landing universe on `/` with lazy-loaded `EduQuestScene` chunk, `manualChunks` splitting, WebGL fallback, and `prefers-reduced-motion` support.

## [0.1.1] — 2026-12-21 (Phase 1.1 Hardening)
### Added
- Migration `002_phase1_hardening.sql`, `auth_sessions`, atomic advisory-locked migrations, 100% Drizzle-vs-SQL parity test, production Dockerfile, live Docker PostgreSQL 16 verification (`127.0.0.1:5435`).

## [0.1.0] — 2026-12-21 (Phase 0 & Phase 1 Foundation)
### Added
- Architecture documentation suite (10 specifications).
- Monorepo scaffold (`@eduquest/shared`, `@eduquest/api`, `@eduquest/web`), migration `001_initial_foundation.sql`, Azerbaijani design system (12 UI components).
