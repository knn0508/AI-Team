# EduQuest — API & Real-Time Protocol Specification

## 1. API Design Principles (Mobile-Ready by Default)

Every endpoint under `/api/v1` is designed simultaneously for the **React PWA** and **future native iOS/Android mobile apps**:
1. **Transport-Agnostic Auth:** Clients authenticate via `Authorization: Bearer <access_token>`. Refresh token rotation supports `HttpOnly; Secure; SameSite=Strict` cookies on web and encrypted SecureStore/Keychain payloads on mobile (`X-Client-Type: web | mobile`).
2. **Zero Answer Leakage:** Active gameplay endpoints serialize `QuestionPublicDto` only (`stem_az`, `stem_latex`, `options`, `diagram_url`, `time_limit_sec`). `correct_option_id` and `solution_steps_az` exist exclusively in `AnswerFeedbackDto`, returned *after* an immutable `question_attempts` row is committed (or room question timer closes).
3. **Standardized Envelope & Azerbaijani Error Codes:** Errors return deterministic machine codes (`ERR_ROOM_LOCKED`, `ERR_MIN_ATTEMPTS_NOT_MET`, `ERR_OTP_RATE_LIMITED`) that clients map to localized `az-Latn-AZ` strings.
4. **Idempotency on Flaky Mobile Networks:** Mutation endpoints that record student progress require `clientAttemptId` (UUID v4) so automatic retries over 3G/4G never double-count attempts or XP.

---

## 2. REST API Catalog (`/api/v1`)

### 2.1 Authentication & Onboarding

| Method | Path | Actor | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/otp/request` | Public (Adult) | Request 6-digit OTP via `+994` SMS or Email (rate-limited). |
| `POST` | `/auth/otp/verify` | Public (Adult) | Verify OTP; creates or logs in `teacher` or `parent` account; issues JWT pair. |
| `POST` | `/auth/student/join-by-code` | Public (Child) | Onboard new student via Parent Invite Code or Teacher Permanent Class Code; sets `displayName` + 4-digit PIN and returns memorable `studentTag` (e.g., `QARTAL-4821`). |
| `POST` | `/auth/student/login` | Public (Child) | Repeat login using `studentTag` + 4-digit PIN. |
| `POST` | `/auth/token/refresh` | Authenticated | Rotate refresh token and issue new 15-minute access token. |
| `POST` | `/auth/logout` | Authenticated | Revoke current refresh token family. |

### 2.2 Guardianship, Classes & Dual-Linking

| Method | Path | Actor | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/parents/children/invite` | `parent` | Create a one-time 8-char code for a new child to sign in at home. |
| `POST` | `/parents/children/claim` | `parent` | Claim guardianship of an existing teacher-onboarded child using a Teacher-issued Claim Code. |
| `GET` | `/parents/children` | `parent` | List linked children (`student_id`, `display_name`, `grade_level`, summary mastery). |
| `POST` | `/classes` | `teacher` | Create a class (auto-generates `permanent_class_code`, e.g., `RYZ-6A92`). |
| `GET` | `/classes` | `teacher` | List teacher's active classes and roster counts. |
| `POST` | `/classes/:classId/rotate-code` | `teacher` (Owner) | Rotate `permanent_class_code` or toggle `is_join_locked`. |
| `POST` | `/classes/:classId/students/:studentId/parent-claim-code` | `teacher` (Owner) | Generate one-time 7-day code for a parent to link to their child's school account. |
| `POST` | `/students/me/enroll` | `student` | Join an additional class by entering a `permanent_class_code`. |

### 2.3 Curriculum, AI Question Drafting & Question Bank

| Method | Path | Actor | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/curriculum/topics?subject=mathematics&grade=6` | Authenticated | Fetch hierarchical curriculum tree (`AZ-MATH-G6-*`). |
| `POST` | `/ai/drafts/generate` | `teacher` | Enqueue async AI generation batch (3–10 questions) for `topicId` + `difficulty`. Returns `202 Accepted` with `jobId`. |
| `GET` | `/ai/drafts/jobs/:jobId` | `teacher` (Owner) | Poll/stream draft batch status and math-verifier diagnostics. |
| `PATCH` | `/ai/drafts/:draftId/approve` | `teacher` (Owner) | Approve (with optional teacher edits) -> promotes item into `questions` table. |
| `PATCH` | `/ai/drafts/:draftId/reject` | `teacher` (Owner) | Reject draft with optional reason (`wrong_grade`, `bad_phrasing_az`, `math_error`). |
| `GET` | `/questions` | `teacher` | Query approved bank (`teacher_private`, `school_shared`, `global_verified`). |
| `POST` | `/question-sets` | `teacher` | Assemble ordered question set for live room or homework practice. |

### 2.4 Solo Practice, Boss Rounds & Live Room Management

| Method | Path | Actor | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/sessions/solo` | `student` | Start solo practice or personalized roadmap quest; returns `sessionId` and first `QuestionPublicDto`. |
| `POST` | `/sessions/boss-round` | `student` | Start spaced-repetition **Boss Round** pulling due items from `spaced_repetition_queue`. |
| `POST` | `/sessions/:sessionId/attempts` | `student` (Owner) | Submit answer for solo/boss session; server verifies, updates mastery & XP, returns `AnswerFeedbackDto` + next question. |
| `POST` | `/rooms` | `teacher` | Open live multiplayer game room from a `questionSetId`; allocates 6-digit `roomPin` in Redis. |
| `POST` | `/rooms/join` | `student` | Validate 6-digit `roomPin` (and class membership if restricted); returns short-lived WebSocket `roomTicket`. |

### 2.5 Deterministic Analytics, Roadmaps & Insights

| Method | Path | Actor | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/classes/:classId/analytics` | `teacher` (Owner) | Class weak-topic matrix, participation rate, and students flagged `needs_support` ($N \ge 5$ attempts). |
| `GET` | `/students/:studentId/analytics` | `parent` (Linked) or `teacher` (Class-Scoped) | Deterministic topic mastery breakdown (teachers restricted to topics in their taught subject). |
| `GET` | `/students/:studentId/roadmap` | `student` (Self) or `parent` (Linked) | Current weekly personalized learning roadmap steps. |
| `GET` | `/students/:studentId/insights/monthly` | `parent` (Linked) | Plain-Azerbaijani monthly progress explanation generated from anonymized aggregates. |

---

## 3. Core Payload Schemas (JSON Examples)

### 3.1 Active Question Payload (Client-Safe — Zero Answer Key)
```json
{
  "questionId": "9f8c2b10-42a1-4c9e-8b2a-71f0e2c91a04",
  "topicId": "2d1a90e2-11c4-4e82-9a31-04b2d8e11099",
  "questionType": "mcq",
  "difficulty": 2,
  "timeLimitSec": 45,
  "publicPayload": {
    "stemAz": "Aşağıdakı kəsrlərdən hansı ən böyükdür?",
    "stemLatex": "\\frac{3}{4}, \\; \\frac{5}{8}, \\; \\frac{7}{12}, \\; \\frac{11}{16}",
    "options": [
      { "id": "A", "textAz": "", "latex": "\\frac{3}{4}" },
      { "id": "B", "textAz": "", "latex": "\\frac{5}{8}" },
      { "id": "C", "textAz": "", "latex": "\\frac{7}{12}" },
      { "id": "D", "textAz": "", "latex": "\\frac{11}{16}" }
    ],
    "hintAz": "Kəsrləri ortaq məxrəcə (48-ə) gətirin."
  }
}
```

### 3.2 Verified Attempt Submission & Post-Lock Response
**Request (`POST /api/v1/sessions/:sessionId/attempts`):**
```json
{
  "clientAttemptId": "c4b2f811-7e91-4d02-a312-9012fe812b77",
  "questionId": "9f8c2b10-42a1-4c9e-8b2a-71f0e2c91a04",
  "submittedAnswer": { "selectedOptionId": "A" },
  "hintUsed": false,
  "clientElapsedMs": 14200
}
```

**Response (`200 OK`):**
```json
{
  "attemptId": "a180d3e4-52b9-4e1a-99f0-112233445566",
  "isCorrect": true,
  "correctAnswer": { "correctOptionId": "A" },
  "solutionStepsAz": "Ortaq məxrəc 48-dir: 3/4 = 36/48, 11/16 = 33/48, 5/8 = 30/48, 7/12 = 28/48. Ən böyüyü 3/4-dür.",
  "gameDelta": {
    "energyEarned": 25,
    "streak": 4,
    "xpEarned": 15
  },
  "masteryPreview": {
    "topicId": "2d1a90e2-11c4-4e82-9a31-04b2d8e11099",
    "masteryScore": 0.7420,
    "masteryBand": "proficient"
  }
}
```

---

## 4. WebSocket Live Room Protocol (`/ws/rooms/:sessionId`)

Connection URL: `wss://api.eduquest.az/ws/rooms/:sessionId?ticket=<short_lived_room_ticket>`

### 4.1 Event Contract

| Direction | Event Type | Actor | Payload Summary & Security Rule |
| :--- | :--- | :--- | :--- |
| **Server -> All** | `room:state_sync` | System | Sent on initial connect & reconnect: phase (`lobby`, `active`, `boss_phase`, `completed`), active `QuestionPublicDto`, `serverDeadlineMs`, player's own tower state, and anonymized class progress bar. |
| **Server -> Host** | `room:roster_updated` | System | Connected student count, nicknames, connection health indicators. |
| **Client -> Server** | `host:start_match` | `teacher` | Transitions room `lobby -> active`; broadcasts `round:question_opened`. |
| **Server -> All** | `round:question_opened` | System | Question index, `QuestionPublicDto` (**no answer key**), `serverDeadlineMs`. |
| **Client -> Server** | `player:submit_answer` | `student` | `{ clientAttemptId, questionId, submittedAnswer, hintUsed }`. Server timestamps receipt against `serverDeadlineMs` (+ 1.5s network grace). |
| **Server -> Player** | `player:answer_result` | System | Immediate private feedback + game resource reward (`energyEarned`) so student can place/upgrade towers without waiting for slow peers, OR held until round lock if teacher selects synchronous quiz-show pacing. |
| **Client -> Server** | `player:game_action` | `student` | `{ action: "PLACE_TOWER" \| "UPGRADE_TOWER", slotIndex, towerType }`. Validated against server-tracked `energyBalance` in Redis. |
| **Server -> All** | ` boss:phase_started` | System | Triggered after primary set finishes: serves each student up to 3 questions they personally missed during the match (or class-wide top missed items if student had 100% accuracy). |
| **Server -> All** | `room:completed` | System | Celebratory non-punitive awards (Top Streak, Boss Slayer, Most Improved — **never displays a bottom-ranked "loser" list**); flushes batch metrics to PostgreSQL. |

### 4.2 Heartbeat & Drop Recovery
- Server pings every `20s`; client responds `pong`.
- Disconnected students remain in Redis `room:players:{sessionId}` until `room:completed`. Reconnecting with a valid `roomTicket` immediately replays `room:state_sync`.
