# EduQuest — Security & Child Privacy Architecture

## 1. Regulatory & Child-Safety Posture

EduQuest processes educational activity for minors (Grades 5–11, ages ~10–17) in Azerbaijan. Our architecture enforces **Privacy by Design** aligned with:
- **Law of the Republic of Azerbaijan on Personal Data** (*"Fərdi məlumatlar haqqında" Azərbaycan Respublikasının Qanunu*) regarding purpose limitation, consent for minors, and cross-border transfer safeguards.
- **GDPR-K / COPPA Best-Practice Benchmarks** for K–12 EdTech platforms.

### 1.1 Child Data Minimization Inventory

| Data Category | Collected for Students? | Architectural Enforcement |
| :--- | :--- | :--- |
| Full legal surname, FIN (National ID), birth date, home address | **No** | No columns exist in `student_profiles`; `display_name` encourages first name + initial (e.g., `"Murad M."`). |
| Student phone number or email address | **No** | Students authenticate via system-generated `student_tag` (`QARTAL-4821`) + 4-digit PIN. |
| Student free-text chat, photos, voice, or camera | **No** | Zero student-to-student chat or avatar photo uploads (`avatar_key` selects from pre-drawn illustrated mascots). |
| Raw GPS / geolocation | **No** | School affiliation is derived solely from `classes.school_id` when enrolled in a school class. |
| External AI exposure of student identity | **Zero** | `PiiZeroGuard` blocks all IDs, names, tags, and school names from outbound LLM requests; child names are interpolated locally *after* the LLM returns generic Azerbaijani prose. |

---

## 2. Threat Model & Concrete Mitigations

| # | Threat Scenario | Vector | Architectural Mitigation |
| :--- | :--- | :--- | :--- |
| **T1** | **Client-Side Answer Inspection** | Tech-savvy student opens Chrome DevTools Network/WS tab during game to inspect JSON for `correctOption`. | Repository query projection physically excludes `answer_key_payload` during `QuestionOpen`. Answer key is queried/revealed solely inside server-side `AttemptVerifierService` *after* submission lock. |
| **T2** | **Score / XP / Timer Forgery** | Modified client JS posts `{ isCorrect: true, xpEarned: 99999, elapsedMs: 100 }`. | Server ignores client score/correctness fields; computes correctness from `submittedAnswer` against DB answer key and measures elapsed time using server Redis `opened_at_server_ms`. |
| **T3** | **IDOR Across Children or Classes** | Parent A requests `GET /api/v1/students/{childB_uuid}/analytics`; Teacher A queries Class B. | Mandatory resource-level guard queries `parent_student_links` (for parents) or active `class_enrollments` joined with `classes.teacher_user_id` AND `subject_slug` (for teachers) on every student-scoped endpoint. |
| **T4** | **Classroom / Live Room Bombing** | Student shares 6-digit Room PIN or Permanent Class Code on social media/WhatsApp. | 1) Live rooms support **"Class-Roster Only"** mode (requiring active enrollment in `class_id`). 2) Teachers have instant **1-click Kick** and **Lock Class Code / Rotate Code** controls. 3) No free-text nickname profanity: nicknames pass an Azerbaijani/Russian/English profanity filter + teacher can rename any roster display name. |
| **T5** | **`+994` SMS OTP Toll Fraud (SMS Pumping)** | Automated bot triggers thousands of SMS OTPs to premium numbers, draining startup SMS budget. | 1) Strict country prefix whitelist (`^\+994(50\|51\|55\|70\|77\|99)[0-9]{7}$`). 2) Dual sliding-window Redis rate limits (max 3 SMS / 10 min per phone, max 10 OTP requests / hour per IP/subnet). 3) Global daily SMS spend circuit breaker with instant webhook alert. |
| **T6** | **Student 4-Digit PIN Brute Force** | Attacker guesses 4-digit PIN for known `student_tag`. | Argon2id hashing + Redis per-tag lockout after **5 failed attempts in 15 minutes**; recovery requires authenticated Teacher or Parent 1-click PIN reset. |
| **T7** | **Prompt Injection via Teacher Topic Notes** | Teacher pastes adversarial instructions in optional generation context field. | Teacher notes are wrapped in delimited untrusted data tags (`<teacher_note>...</teacher_note>`), output is constrained to strict JSON Schema, pass-checked by `packages/math-verify`, and visible *only* to that requesting teacher until approved. |
| **T8** | **Public Shaming via Leaderboards** | Weak students feel humiliated by bottom-rank classroom projection. | Projector HUD shows **Top 3 / Streak Milestones / Collective Boss Damage** only—never ranks the bottom half of the class publicly, and never displays academic `mastery_band` on the shared projector screen. |

---

## 3. Cryptography, Transport & Secrets Hygiene

- **Transport Security:** TLS 1.3 enforced at Cloudflare edge (`Strict-Transport-Security: max-age=31536000; includeSubDomains`), `wss://` mandatory for all WebSockets.
- **Credential & Code Hashing:**
  - Student PINs: `Argon2id` (`memoryCost: 19456 KB`, `timeCost: 2`, `parallelism: 1`).
  - Short-lived OTPs & Invite Codes: `HMAC-SHA256` with server secret pepper, verified via `crypto.timingSafeEqual`.
  - JWT Signing: Asymmetric `EdDSA` (`Ed25519`) keypair with `kid` header supporting zero-downtime key rotation.
- **Browser Hardening Headers (`@fastify/helmet`):**
  - Strict `Content-Security-Policy` (`default-src 'self'; script-src 'self'; img-src 'self' data: https://<r2-cdn-domain>; connect-src 'self' wss://<api-domain>; frame-ancestors 'none'`).
  - Zero third-party ad trackers, Meta pixels, or behavioral analytics SDKs anywhere on student routes.
- **Secrets Management:** All API keys (`DATABASE_URL`, `REDIS_URL`, `JWT_PRIVATE_KEY`, `LLM_API_KEY`, `SMS_API_KEY`) injected strictly via runtime environment variables / secret manager—validated at boot with Zod (`env.schema.ts` fails fast on missing secrets) and never committed to Git.

---

## 4. Data Lifecycle, Unenrollment & Deletion Rights

1. **Class Unenrollment vs. Account Deletion:** When a teacher removes a student from `class_enrollments`, the teacher immediately loses visibility into that student's analytics, while the student's personal mastery history and Parent link remain intact.
2. **Parent Right to Erasure:** A verified linked Parent can request child profile deletion (`DELETE /api/v1/parents/children/:studentId`). Within a 7-day grace window (preventing accidental taps), `student_profiles` and `parent_student_links` are purged; historical `question_attempts` are either cascade-deleted or de-identified for aggregate curriculum difficulty calibration.
3. **Audit Trail:** Administrative actions, teacher draft approvals, parent guardianship claims, and PIN resets write append-only records to `security_audit_logs` (`actor_id`, `action`, `target_id`, `ip_hash`, `created_at`).
