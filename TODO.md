# EduQuest — TODO & Phase Tracker

## Completed (Phase 0, 1, 1.1, Landing, Phase 2, Phase 3)
- [x] Phase 0 architecture & ADR specifications
- [x] Phase 1 monorepo foundation & Azerbaijani design system
- [x] Phase 1.1 security audit fixes & live Docker PostgreSQL 16 verification
- [x] Cinematic 3D landing page (`/`) with Three.js + GSAP ScrollTrigger + zero build warnings
- [x] Phase 2 email + password authentication (no OTP) across Parent, Teacher, and Student roles
- [x] Phase 2 secure hashed parent single-use invitations & teacher class invitation codes
- [x] Phase 2 HttpOnly cookie sessions, CSRF checks, rate limiting, and RBAC guards
- [x] Phase 2 demo accounts seed & reset scripts (`aylin.demo@eduquest.local` / `Demo@202612`)
- [x] Phase 3 migration `004_phase3_teacher_classroom_rooms.sql` & Azerbaijani Mathematics topics seed (Grades 5–11)
- [x] Phase 3 teacher dashboard (real counts + clearly tagged demo analytics placeholders)
- [x] Phase 3 classroom management (create, edit, permanent code copy/regenerate/revoke, multi-class membership, remove student)
- [x] Phase 3 privacy-safe student management (nickname, avatar, grade, memberships, progress, last activity; zero real email/phone/user_id exposure)
- [x] Phase 3 room creation wizard, unique active 6-digit PIN with collision retry & expiry on `FINISHED`, and `WAITING → STARTING → ACTIVE → PAUSED → FINISHED` state machine

## Upcoming (Phase 4+ — Do NOT Start Without Approval)
- [ ] Phase 4: AI question drafting pipeline (`LlmProvider`, PII-zero firewall, deterministic math verifier) & Teacher approval studio
- [ ] Phase 4: *Qala müdafiəsi* (Canvas 2D) solo practice + WebSocket live game rooms + Boss Round spaced repetition
- [ ] Phase 5: Deterministic EWMA mastery analytics, parent monthly insights, school pilot hardening & production email/password-reset flow
