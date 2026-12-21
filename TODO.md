# EduQuest — TODO & Phase Tracker

## Completed (Phases 0–4)
- [x] Phase 0 architecture & ADR specifications
- [x] Phase 1 monorepo foundation & Azerbaijani design system
- [x] Phase 1.1 security audit fixes & live Docker PostgreSQL 16 verification
- [x] Cinematic 3D landing page (`/`) with Three.js + GSAP ScrollTrigger + zero build warnings
- [x] Phase 2 email + password authentication (no OTP) across Parent, Teacher, and Student roles
- [x] Phase 3 teacher dashboard, classroom management, privacy-safe student management
- [x] Phase 4 migration `005_phase4_question_engine_ai.sql` (subjects, learning objectives, immutable `question_versions`, `question_reviews`, 8 seeded sample questions)
- [x] Phase 4 deterministic safe math validator (NO `eval()`) for arithmetic, fractions, percentages, decimals, and equalities
- [x] Phase 4 AI provider abstraction (`openai`, `gemini`, `anthropic`, `none`) with timeout, retry, Zod schema validation & honest `503` unconfigured handling
- [x] Phase 4 Azerbaijani Teacher Question Bank, Review Queue, Edit/Approve/Reject/Archive & Student Preview UI (`/teacher/questions`)
- [x] Phase 4 strict student delivery API (approved-only, zero answer-key leak, server-side answer check)

## Upcoming (Do NOT Start Without Approval)
- [ ] **Phase 5:** Core Single-Player Game Engine (*Qala müdafiəsi*, solo practice sessions, Boss Round spaced repetition, deterministic mastery calculation)
- [ ] **Phase 6 (Deferred / Future):** Real-Time Multiplayer (WebSockets, live rooms, Team March, live leaderboards)
- [ ] **Phase 7:** Parent monthly insights, school admin controls, production email/password-reset flow
