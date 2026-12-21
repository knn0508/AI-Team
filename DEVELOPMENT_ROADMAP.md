# EduQuest — Development Roadmap (Vertical-Slice Plan)

> **Execution Discipline:** Every phase ships an end-to-end testable vertical slice with automated verification gates before the next phase starts. Features not required to prove classroom learning and teacher adoption in Azerbaijan are explicitly deferred.

---

## 1. Macro Delivery Timeline (12-Week MVP -> School Pilot)

```mermaid
flowchart LR
    P0["Phase 0: Architecture & Decisions Gate (Current)"] --> P1["Phase 1 (Weeks 1-2): Foundation, Auth & Class/Parent Linking"]
    P1 --> P2["Phase 2 (Weeks 3-5): Curriculum, AI Drafter, Math Verifier & Teacher Studio"]
    P2 --> P3["Phase 3 (Weeks 6-8): Solo Quest, Canvas 2D Tower Defense & Live WS Rooms"]
    P3 --> P4["Phase 4 (Weeks 9-10): Boss Round Spaced Repetition, Mastery & Insights"]
    P4 --> P5["Phase 5 (Weeks 11-12): Hardening, Low-End Android QA & School Pilot Launch"]
```

---

## 2. Phase-by-Phase Deliverables & Verification Gates

### Phase 1: Foundation, Adult OTP & Child Onboarding (Weeks 1–2)
- **Deliverables:**
  - `pnpm` monorepo (`apps/api`, `apps/web`, `packages/shared`) + Docker Compose (`PostgreSQL 16`, `Redis 7`) + CI pipeline (TypeScript strict check, Vitest, SQL migrations).
  - Adult OTP login (`OtpProvider` with local console/email dev adapter + `+994` SMS gateway adapter).
  - Teacher Class creation (`permanent_class_code`, join lock, code rotation) and Parent Child-Invite / Claim flows.
  - Student zero-PII join flow (`student_tag` + 4-digit PIN) and RBAC + resource-ownership guards.
- **Exit Verification Gate:**
  - Integration tests proving: (1) Students cannot self-register without a valid Parent or Class code; (2) Teacher A cannot read Teacher B's class or Parent A's unlinked child (`403 Forbidden`); (3) Teacher-first student can be claimed by Parent without duplicating `student_id`.

### Phase 2: Curriculum Tree, AI Drafting Pipeline & Approval Studio (Weeks 3–5)
- **Deliverables:**
  - Seed official Azerbaijani **Grades 5–7 Mathematics** curriculum taxonomy (`curriculum_subjects`, `curriculum_topics`, prerequisite links).
  - `LlmProvider` adapter + `PiiZeroGuard` + `packages/math-verify` exact fraction/decimal checker + BullMQ generation worker.
  - Teacher Review Studio UI (KaTeX preview, keyboard-fast Approve / Edit & Approve / Reject workflow—zero unnecessary UI animation on rapid review actions).
  - Question Set builder + seed bank of 150+ pre-verified Grades 5–7 Math questions so pilot teachers have day-one content.
- **Exit Verification Gate:**
  - Automated tests proving: (1) Unapproved `ai_question_drafts` never appear in any student query; (2) `math-verify` catches deliberate wrong arithmetic sums and equivalent fraction distractors (`1/2` vs `2/4`); (3) Outbound LLM payload serializer strips/rejects any injected `+994` phone, email, or UUID.

### Phase 3: Core Gameplay — Solo Practice, Canvas 2D *Tower Defense* & Live Rooms (Weeks 6–8)
- **Deliverables:**
  - `packages/game-core` headless *Qala Müdafiəsi* (Tower Defense) state machine + `<TowerCanvas2D />` renderer + `<QuestionOverlay />` KaTeX HUD.
  - Solo Practice REST loop with idempotent `clientAttemptId` and stripped answer keys.
  - WebSocket Live Room server (`6-digit PIN`, lobby roster, server-clock countdown, private immediate feedback + live projector class progress bar, disconnect/reconnect state sync).
  - Installable PWA manifest + Workbox service worker precaching fonts, KaTeX assets, and sprite atlas.
- **Exit Verification Gate:**
  - Load & anti-cheat verification: (1) Inspecting network/WS frames during active question shows zero answer key bytes; (2) Simulated 35 concurrent WebSocket student clients in 1 room with 20% packet drop/reconnect complete a 12-question match with zero lost attempts; (3) Sustained 60fps (`<16.7ms` frame time) profiled under Chrome CPU/GPU throttling & mid-range Android hardware.

### Phase 4: The Boss Round, Deterministic Mastery & Monthly Insights (Weeks 9–10)
- **Deliverables:**
  - End-of-match **Boss Round** resurgence of in-session missed questions + cross-session Leitner `spaced_repetition_queue`.
  - Deterministic EWMA `student_topic_mastery` engine enforcing the $N \ge 5$ attempts threshold (`insufficient_data` guard) and keeping tower game scores decoupled from academic mastery.
  - Teacher Real-Time Class Weak-Topic Heatmap + Pre/Post Pilot Diagnostic session mode.
  - Rule-based Weekly Student Roadmap + PII-zero Monthly Plain-Azerbaijani AI Insight generator for Parents and Teachers.
- **Exit Verification Gate:**
  - Unit tests verifying exact EWMA math across cold-start ($N < 5$), hint penalties, difficulty weights, and verifying that losing a Tower Defense wave while answering 100% of math questions yields high `mastery_score`.

### Phase 5: Pilot Hardening, Security Audit & 2–3 School Pilot (Weeks 11–12)
- **Deliverables:**
  - Azerbaijani copy & mathematical terminology QA with 2 practicing math teachers.
  - SMS rate-limit & spend circuit-breaker testing, automated daily PostgreSQL encrypted backups, Sentry/OpenTelemetry error monitoring (PII-scrubbed).
  - Pilot onboarding in **2–3 Azerbaijani schools (5 teachers, Grades 5–7 Math)** using Pre-Test -> 4 Weeks Gameplay -> Post-Test validation protocol (directly addressing Slide `08_levels` gamification efficacy check).

---

## 3. Explicitly Deferred Scope (Post-Pilot — Level 3 · GROW)

To protect MVP velocity and keep maintenance lean, the following are intentionally **out of scope** until Pilot metrics confirm teacher retention:
- Second and third game skins (*Bazaar*, *Team Campaign*) — architecture supports them via `game_skin` adapter, but only *Tower Defense* ships in MVP.
- Automated online card billing / subscriptions — pilot schools onboard via manual `plan_tier = 'pilot'` toggle; B2B school invoicing and local payment gateway integration follow pilot pricing validation.
- Grades 8–11 and non-Math subjects.
- Native App Store / Play Store binaries (the mobile-first PWA + `/api/v1` contract serves pilot mobile users with zero app-store review delay).
- Live two-way roster sync with *Rəqəmsal məktəb* (`schools.external_lms_ref` column reserves the integration key cleanly).
