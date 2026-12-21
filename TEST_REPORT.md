# EduQuest — Phase 3 Test Report

> **Executed:** 2026-12-21
> **Database Under Test:** Live Docker `postgres:16-alpine` (`eduquest-postgres` on `127.0.0.1:5435`)

## Automated Suite Summary (`npm test`)
- **Test Files:** `3 passed (3)`
- **Total Tests:** `20 passed (20)`
- **TypeScript (`npm run typecheck`):** `0 errors` across `@eduquest/shared`, `@eduquest/api`, `@eduquest/web`
- **ESLint (`npm run lint`):** `0 errors, 0 warnings`
- **Production Build (`npm run build`):** Passed cleanly with zero chunk warnings (`vite v6.4.6`)

## Coverage by Test Suite

### 1. `packages/shared/src/schemas.test.ts` (7 tests)
- Phase 2: Parent/Teacher/Student registration & login validation, grade bounds 5–11.
- Phase 3: `updateClassSchema` (name length, grade 5–11, `isJoinLocked`).
- Phase 3: `createRoomSchema` (title, class UUID, game mode, non-empty topics, question count & duration bounds).
- Phase 3: `transitionRoomStatusSchema` & `VALID_ROOM_TRANSITIONS` (`WAITING`, `STARTING`, `ACTIVE`, `PAUSED`, `FINISHED`).

### 2. `apps/api/src/app.test.ts` (5 live PG16 integration tests)
- **Schema Parity:** 100% table & column parity verified between PostgreSQL `information_schema.columns` (after `001`, `002`, `003`, `004`) and Drizzle `schema.ts`.
- **Argon2id Crypto:** Verifies `$argon2id$` prefix, valid match, wrong password rejection.
- **Workflow A + C (Parent → Single-Use Invitation → Student):** Full auth, hashing, revocation, and RBAC flow.
- **Workflow B + D (Teacher → Class Code → Student) + Security Edge Cases:** Full enrollment, invalid/expired code checks, refresh cookie rotation.
- **Phase 3 Teacher, Classroom, Privacy & Room Lifecycle:**
  - `GET /api/v1/curriculum/topics?grade=6` returns seeded Azerbaijani topics.
  - Class create, `PATCH` update, code regenerate (old code rejected with `404`), code revoke (`isJoinLocked = true`, `invite_code_hash = NULL`, rejected with `404`).
  - Multi-class membership via `POST /api/v1/student/enroll`; removing student from class 1 preserves membership in class 2.
  - Privacy check: class detail and student profile responses NEVER expose student `email`, `passwordHash`, or `password_hash`.
  - Cross-teacher `403` isolation on classes, student profiles, and rooms.
  - Student `403` on teacher dashboard, rooms, and class detail.
  - Room creation generates unique 6-digit PIN; forced PIN collision retries cleanly via injected `pinGenerator`.
  - Room lifecycle: `WAITING → ACTIVE` rejected with `409`; `WAITING → STARTING → ACTIVE → PAUSED → ACTIVE → FINISHED` succeed; `FINISHED` clears `room_pin` to `NULL` and sets `finishedAt`; reopening from `FINISHED` rejected with `409`.
  - `GET /api/v1/teacher/dashboard` returns accurate `totalClasses`, `totalStudents`, `activeRoomsCount`, and `recentSessions`.

### 3. `apps/web/src/App.test.tsx` (8 tests)
- Phase 2: Landing page 7 scenes, `prefers-reduced-motion`, login redirect, login/parent/teacher/student validation, student cross-role `403` with zero tokens in web storage.
- Phase 3: Teacher shell & navigation render cleanly on `/teacher/dashboard`, `/teacher/classes`, and `/teacher/rooms` for authenticated teachers.
