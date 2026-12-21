# EduQuest — Project Status

> **Last Updated:** 2026-12-21
> **Current Phase:** **Phase 2 Completed — Awaiting Approval for Phase 3**

| Phase | Scope | Status | Verification |
| :--- | :--- | :--- | :--- |
| **Phase 0** | Architecture & ADR Documentation (10 specs) | Completed | Reviewed |
| **Phase 1 & 1.1** | Monorepo, Design System, Migrations `001`–`002`, Audit Hardening | Completed | Verified on Docker PostgreSQL 16 |
| **Landing Page** | Cinematic 3D 7-scene Azerbaijani landing page (Three.js + GSAP) | Completed | Build warning-free, reduced-motion & fallback tested |
| **Phase 2** | **Email + Password Auth (No OTP), Role Registration, Secure Invitations, Demo Seed** | **Completed** | **15/15 Vitest tests passed on live Docker PG16, typecheck/lint/build green** |
| **Phase 3** | Curriculum Seed, AI Question Drafting, Teacher Approval Studio | **Not Started** | Blocked until user approval |

## Active Authentication Rule
**EduQuest does not use OTP for parent, teacher, or student authentication. All users authenticate using email and password. Student invitation codes are required only during student registration.**

## Live Local Infrastructure
- `eduquest-postgres` (`postgres:16-alpine`): `127.0.0.1:5435` (healthy)
- `eduquest-redis` (`redis:7-alpine`): `127.0.0.1:6381` (healthy)
- Applied migrations: `001_initial_foundation.sql`, `002_phase1_hardening.sql`, `003_phase2_email_password_auth.sql`
