# EduQuest — Phase 2 Test Report

> **Executed:** 2026-12-21
> **Database Under Test:** Live Docker `postgres:16-alpine` (`eduquest-postgres` on `127.0.0.1:5435`)

## Automated Suite Summary (`npm test`)
- **Test Files:** `3 passed (3)`
- **Total Tests:** `15 passed (15)`
- **TypeScript (`npm run typecheck`):** `0 errors` across `@eduquest/shared`, `@eduquest/api`, `@eduquest/web`
- **ESLint (`npm run lint`):** `0 errors, 0 warnings`
- **Production Build (`npm run build`):** Passed cleanly with zero chunk warnings

## Coverage by Test Suite

### 1. `packages/shared/src/schemas.test.ts` (4 tests)
- Parent registration validation (email format, strong password, confirmation mismatch, required terms).
- Teacher registration validation (required Azerbaijani full name, email, password, terms).
- Student registration requires invitation code; student login requires only email + password.
- Grade bounds strictly restricted to 5–11 on parent invitations and teacher classes.

### 2. `apps/api/src/app.test.ts` (4 comprehensive live PG16 integration tests)
- **Schema Parity:** 100% table & column parity verified between PostgreSQL `information_schema.columns` (after `001`, `002`, `003`) and Drizzle `schema.ts`.
- **Argon2id Crypto:** Verifies `$argon2id$` prefix, valid match, wrong password rejection.
- **Workflow A + Workflow C (Parent → Single-Use Invitation → Student):** Parent registers → password stored as Argon2id hash → duplicate email returns `409` → wrong password returns `401` (`"Email və ya şifrə yanlışdır."`) → parent creates single-use invite → raw code NOT stored in DB (only HMAC hash) → `/auth/invitations/validate` confirms `valid: true, kind: 'parent'` without leaking parent email → student registers → invite marked `consumed` → reuse returns `409` → student blocked from `/parent/*` & `/teacher/*` (`403`) → student logs out → `/auth/me` revoked (`401`) → student logs in using **only email and password** → parent lists linked child.
- **Workflow B + Workflow D (Teacher → Class Code → Student) + Security Edge Cases:** Teacher registers → blocked from `/parent/*` (`403`) → creates class → student registers via class code → enrolled strictly in that class → invalid code returns `404` → expired code returns `403` and `valid: false, status: 'expired'` → HttpOnly cookie refresh rotation rotates `eq_refresh`.

### 3. `apps/web/src/App.test.tsx` (7 tests)
- Cinematic 7-scene Azerbaijani landing page & interactive game mode switching.
- `prefers-reduced-motion` skips WebGL `<canvas>` mount.
- Unauthenticated redirect from protected routes to `/login` (email + password, links to all 3 registration pages).
- Login form validation (no OTP).
- Student registration validation (mandatory invitation code, nickname, email, passwords).
- Parent & teacher registration validation.
- Cross-role `403` block (`/teacher/classes` accessed by student) with **zero tokens in `localStorage` or `sessionStorage`**.

## Manual / Live Verification Notes
- Applied `003_phase2_email_password_auth.sql` cleanly against live `eduquest-postgres` (`127.0.0.1:5435`).
- Executed `npm run db:seed:demo` cleanly against live `eduquest-postgres`.
- **Environment Observation:** While checking `http://localhost:4000/api/v1/health`, an already-running `dev:api` process reported `database: "disconnected"` until `.env` has `DATABASE_URL=postgresql://eduquest:eduquest_dev_only@127.0.0.1:5435/eduquest` and the dev API process is restarted (note: `npm run db:migrate` & `npm test` passed with `DATABASE_URL` pointing to `127.0.0.1:5435`).
