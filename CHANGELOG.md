# EduQuest — Changelog

## [0.5.0] — 2026-12-21 (Phase 5: Core Single-Player Game Engine)
### Added
- Migration `006_phase5_single_player_games.sql` extending `game_sessions` for single-player state (`created`, `in_progress`, `paused`, `completed`, `abandoned`, `expired`), adding `game_session_questions`, `game_results`, `student_mistakes` (Mistake Bank), `student_wallet_transactions` (idempotent auditable rewards), and seeding 8 more manually verified approved Mathematics questions (16 total).
- Updated Drizzle schema (`apps/api/src/db/schema.ts`) maintaining 100% SQL parity.
- Shared game engine contracts & centralized server scoring config (`packages/shared/src/games.ts`).
- Backend single-player game engine service (`apps/api/src/services/game-engine-service.ts`) with atomic `FOR UPDATE` transactions, idempotent answer submission & reward payouts, zero answer-key exposure before submission, Mistake Bank spaced repetition progression (`new → learning → reviewing → mastered`), Boss Battle HP/streaks, and Tower Defense waves/castle HP.
- Student API endpoints: `GET /student/dashboard`, `GET /student/games`, `POST /student/games/:gameType/sessions`, `GET /student/games/sessions/:sessionId`, `POST /student/games/sessions/:sessionId/answers`, `POST /student/games/sessions/:sessionId/complete`, `POST /student/games/sessions/:sessionId/abandon`, `GET /student/games/results`, `GET /student/mistakes`.
- Azerbaijani single-player frontend: `StudentGamePlayPage.tsx` (all 4 playable modes with refresh restore, timer, explanations, exit dialog, results screen), `StudentMistakesPage.tsx`, upgraded `StudentHomePage` dashboard (XP, coins, level, best score, active session resume, recent results), and upgraded `StudentGamesPage` 4-mode catalog.
- Phase 5 automated tests (28/28 passed on live Docker PG16).

### Scope Note
- **All Phase 5 games are strictly single-player.** Multiplayer remains deferred to **Phase 6**.

## [0.4.0] — 2026-12-21 (Phase 4: Question Engine & AI Question Generation)
### Added
- Migration `005_phase4_question_engine_ai.sql` adding `azerbaijani` subject, `learning_objectives`, `question_versions`, `question_reviews`, extending `ai_question_drafts` & `questions` for 4 question types (`mcq`, `true_false`, `numeric`, `short_answer`), full status lifecycle (`draft`, `pending_review`, `approved`, `rejected`, `archived`), and seeding repeatable initial Azerbaijani & Math topics/objectives plus 8 manually verified sample approved questions.
- Updated Drizzle schema (`apps/api/src/db/schema.ts`) maintaining 100% SQL parity.
- Shared question contracts & Zod schemas (`packages/shared/src/questions.ts`), AI error codes (`packages/shared/src/errors.ts`), and deterministic safe math validator (`packages/shared/src/math-validator.ts` — recursive descent parser with NO `eval()`).
- AI provider abstraction (`apps/api/src/services/ai-provider.ts`) supporting `openai`, `gemini`, `anthropic`, and `none` (fails honestly with `503` when unconfigured; timeout/retry/JSON-Zod validation; zero PII sent).
- Question engine service (`apps/api/src/services/question-service.ts`) and Fastify API routes for filters, stats, AI draft generation, draft review/edit/approve/reject, immutable versioning, archiving, and student-only approved question delivery with zero answer-key exposure + server-side answer verification.
- Azerbaijani Teacher UI: `TeacherQuestionBankPage.tsx` (`/teacher/questions`) with KPI stats, filters/search, Draft Review queue, AI Question Generator form, Edit/Reject modals, and separate Student Preview vs Teacher Answer View modals.
- Comprehensive tests (`packages/shared/src/questions.test.ts`, Phase 4 API & frontend tests — 26/26 passed on live Docker PG16 using mocked AI provider).

### Deferred
- **Real-time multiplayer** (WebSockets, live lobbies, Team March) explicitly marked deferred to **Phase 6**.

## [0.3.0] — 2026-12-21 (Phase 3: Teacher & Classroom Management)
### Added
- Migration `004_phase3_teacher_classroom_rooms.sql` updating `game_sessions.status` (`WAITING | STARTING | ACTIVE | PAUSED | FINISHED`), `game_sessions.game_skin` (`tower_defense | speed_race | bazaar | team_campaign`), adding `title`, `paused_at`, `finished_at`, partial unique active PIN index `idx_active_room_pin`, `idx_game_sessions_host_status`, and seeding Azerbaijani Mathematics `curriculum_topics` (Grades 5–11).
- Updated Drizzle `gameSessions` schema in `apps/api/src/db/schema.ts` maintaining 100% SQL parity.
- Shared Phase 3 contracts & Zod schemas (`ROOM_STATUSES`, `ROOM_GAME_MODES`, `VALID_ROOM_TRANSITIONS`, `updateClassSchema`, `createRoomSchema`, `transitionRoomStatusSchema`, and DTOs).
- Teacher backend service (`apps/api/src/services/teacher-service.ts`) and `generateRoomPin()` crypto helper with ownership checks, multi-class student membership, privacy-safe student queries (no email/phone/password_hash/user_id), PIN collision retry loop, and atomic `FOR UPDATE` room state transitions clearing `room_pin` on `FINISHED`.
- API routes: `GET /api/v1/curriculum/topics`, `GET /api/v1/teacher/dashboard`, `GET/PATCH /api/v1/teacher/classes/:classId`, `POST /api/v1/teacher/classes/:classId/code/regenerate`, `POST /api/v1/teacher/classes/:classId/code/revoke`, `DELETE /api/v1/teacher/classes/:classId/students/:studentId`, `GET /api/v1/teacher/students/:studentId`, `GET/POST /api/v1/teacher/rooms`, `GET /api/v1/teacher/rooms/:roomId`, `POST /api/v1/teacher/rooms/:roomId/transition`.
- Azerbaijani Teacher UI: upgraded `TeacherDashboardPage` (with explicit `Demo nümunə` labels on placeholder metrics), `TeacherClassesPage`, `TeacherClassDetailPage` (edit modal, code copy/regenerate/revoke, privacy-safe student list & profile modal), `TeacherRoomsPage` (3-step room creation wizard), and `TeacherRoomDetailPage` (waiting/active/paused/finished screens with 6-digit PIN & lifecycle controls).
- Phase 3 unit and integration tests across `@eduquest/shared`, `@eduquest/api`, and `@eduquest/web` (20/20 passed on live Docker PG16).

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
