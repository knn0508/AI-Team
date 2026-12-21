# EduQuest — Decision Log

## DEC-001 — Phase 0/1 Architecture Stack
- **Date:** 2026-12-21
- **Decision:** TypeScript modular monolith (`pnpm`/npm workspaces), React 19 + Vite 6 + Tailwind v4 frontend, Fastify 5 backend, PostgreSQL 16 + Drizzle ORM, Redis 7 (reserved for Phases 3+), custom Canvas 2D planned for game engine.
- **Status:** Approved & Implemented.

## DEC-002 — Phase 1.1 Pre-Phase-2 Security Hardening
- **Date:** 2026-12-21
- **Decision:** Replaced custom JWT parser with `jose`, added revocable `auth_sessions` table, enforced `pg_advisory_xact_lock` atomic SQL migrations, achieved 100% Drizzle-vs-SQL parity, verified against live Docker PostgreSQL 16 (`127.0.0.1:5435`).
- **Status:** Approved & Implemented.

## DEC-003 — Phase 2 Authentication Rule (No OTP)
- **Date:** 2026-12-21
- **Decision:** **EduQuest does not use OTP for parent, teacher, or student authentication. All users authenticate using email and password. Student invitation codes are required only during student registration.**
- **Details:**
  - Parent registration: Email + Password + Confirm Password + Terms.
  - Teacher registration: Full Name + Email + Password + Confirm Password + Terms.
  - Student registration: Nickname + Email + Password + Confirm Password + Invitation Code (Parent single-use code OR Teacher class invitation code).
  - Subsequent student logins require **only email and password** (never ask for the invitation code again).
  - Password hashing: **Argon2id** (`@node-rs/argon2`, `19 MiB`, `t=2`, `p=1`, unique library-generated salt).
  - Invitation codes: stored exclusively as `HMAC-SHA256` hashes with `INVITE_CODE_PEPPER`. Raw codes are never persisted or logged.
  - Browser sessions: `HttpOnly`, `SameSite=Lax`, `Secure` (production) cookies (`eq_access` 15m + `eq_refresh` 14d rotated & revocable via `auth_sessions`). No tokens exposed in JSON responses or stored in `localStorage`/`sessionStorage`.
  - Demo student (`aylin.demo@eduquest.local` / `Demo@202612`) logs in using normal email + password authentication. Code `202612` is preserved strictly as a hashed demo class invitation code (never a password bypass).
- **Status:** Approved & Implemented.
