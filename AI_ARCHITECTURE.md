# EduQuest — AI & Deterministic Learning Analytics Architecture

## 1. Core Architectural Rule: "Code Computes; AI Drafts and Explains"

EduQuest uses Large Language Models strictly where generative language adds high leverage—**drafting Azerbaijani curriculum-aligned math problems** and **translating pre-computed numeric mastery statistics into warm, plain-Azerbaijani summaries for teachers and parents**—while strictly prohibiting LLMs from:
1. Scoring student answers.
2. Computing percentages, averages, weak-topic classifications, or mastery scores.
3. Directly serving unreviewed questions to students.
4. Receiving any student, parent, teacher, or school Personally Identifiable Information (PII).

---

## 2. Vendor-Agnostic AI Provider Abstraction

External models are isolated behind an internal TypeScript port (`LlmProvider`) using structured JSON Schema outputs validated by `Zod`:

```typescript
export interface LlmProvider {
  readonly providerId: string; // e.g., 'google:gemini-2.5-flash', 'openai:gpt-4.1-mini'
  generateQuestionDrafts(input: CurriculumDraftPrompt): Promise<RawQuestionDraftBatch>;
  narrateAggregatedInsight(input: AnonymizedStatsSummary): Promise<LocalizedInsightText>;
}
```

### Provider Evaluation for Azerbaijani Grades 5–7 Math

| Provider / Model Tier | Azerbaijani (`az-Latn-AZ`) Fluency | Structured JSON & Math Reliability | Approx. Cost per 1,000 Drafted Questions | Architectural Role |
| :--- | :--- | :--- | :--- | :--- |
| **Google Gemini 2.5 Flash** | Strong grammatical suffixes & natural math textbook phrasing when few-shot grounded | Native `responseSchema` JSON mode; fast (< 4s/batch) | **~$0.25 – $0.45** | **Recommended Primary Model** (best cost/speed/quality balance) |
| **OpenAI GPT-4.1 mini / GPT-4o** | Very strong Azerbaijani morphology and word-problem storytelling | Native Structured Outputs (`strict: true`) | ~$0.40 (mini) / ~$3.50 (4o) | **Recommended Fallback / Escalation Model** |
| **Self-Hosted Open Weights** *(Qwen / Llama)* | Noticeably weaker Azerbaijani morphological accuracy in word problems | Requires dedicated GPU hosting ($150–$400/mo idle cost) | Unfavorable at MVP volume | Deferred unless future state on-prem sovereignty mandates it |

---

## 3. PII-Zero Outbound Firewall

Before any payload reaches an external `LlmProvider`, it passes through a deterministic **Outbound Schema Whitelist** (`PiiZeroGuard`):
- **Allowed Outbound Fields:** `grade_level` (`5..7`), `curriculum_standard_code`, `topic_title_az`, `difficulty` (`1..5`), `question_type`, and **pure anonymous numeric distributions** (e.g., `{ topicTitleAz: "Adi kəsrlərin vurulması", attemptsCount: 18, accuracyPct: 44.4, commonErrorPattern: "denominator_multiplied_only" }`).
- **Physically Unreachable Fields:** `PiiZeroGuard` accepts value objects that do not carry `student_id`, `display_name`, `student_tag`, `school_name`, `class_name`, `phone_e164`, or free-text student chat inputs—plus runs a regex/pattern assertion rejecting `+994` numbers, emails, and UUIDs before network dispatch.

---

## 4. AI Question Generation, Math Verification & Approval Pipeline

LLMs occasionally hallucinate arithmetic steps or produce two equivalent MCQ distractors (e.g., $\frac{2}{4}$ and $\frac{1}{2}$). EduQuest inserts a **Deterministic Symbolic/Arithmetic Verifier (`packages/math-verify`)** *before* the draft even reaches the teacher's review queue:

1. The LLM outputs a structured JSON draft containing **both** the Azerbaijani word problem/LaTeX stem **and** a machine-evaluatable `verificationExpression` (e.g., `(3/4) + (5/8)` -> expected `11/8`) plus distractor values.
2. `packages/math-verify` evaluates the exact rational/decimal expression deterministically:
   - Confirms `verificationExpression` equals `proposedAnswer`.
   - Confirms all 4 MCQ options are mathematically distinct (rejecting equivalent fractions like `0.5` and `1/2`).
   - Flags or auto-regenerates failed items (max 1 retry) before saving to `ai_question_drafts`.
3. The Teacher reviews pending drafts in the Approval Studio, optionally edits Azerbaijani phrasing, and clicks **Təsdiqlə (Approve)**, promoting an immutable copy into `questions`.

```mermaid
flowchart LR
    T["Teacher Selects Grade 6 Topic & Difficulty"] --> Q["Enqueue BullMQ Job"]
    Q --> Prompt["Curriculum Grounder (AZ Textbook Terminology + Few-Shot Examples)"]
    Prompt --> Guard["PII-Zero Outbound Guard"]
    Guard --> LLM["LlmProvider (Structured JSON Output)"]
    LLM --> Verify{"Deterministic Math Verifier (Exact Fraction / Equivalence Check)"}
    Verify -->|"Mismatch or Duplicate Distractor"| Retry["Auto-Repair / Flag Warning"]
    Verify -->|"Verified Valid"| Quarantine[("ai_question_drafts (Status: pending)")]
    Retry --> Quarantine
    Quarantine --> Review["Teacher Review Studio (Approve / Edit / Reject)"]
    Review -->|"Approve / Edit+Approve"| Bank[("questions (Approved Question Bank)")]
    Review -->|"Reject"| Audit["Log Rejection Reason for Prompt Tuning"]
    Bank --> Play["Available for Live Rooms & Solo Quests"]
```

---

## 5. Deterministic Mastery Calculation & Analytics Pipeline

### 5.1 Minimum Data Threshold (Preventing False Weak Labels)
Per the product invariant from slide `04_round`: **a single lucky guess or two careless taps must never label a child "weak" or "mastered."**
- **Threshold Rule:** While `attempts_count < 5` on a `topic_id`, `mastery_band` remains `'insufficient_data'` ("Hələ kifayət qədər cavab yoxdur").

### 5.2 Deterministic Topic Mastery Formula
When a verified attempt $i$ is recorded on topic $T$, backend code updates `mastery_score` $M_t \in [0, 1]$ deterministically using difficulty-weighted Exponentially Weighted Moving Average (EWMA):

$$s_i = \begin{cases} 1.0 & \text{if correct and no hint} \\ 0.7 & \text{if correct with hint} \\ 0.0 & \text{if incorrect} \end{cases}$$

$$w_i = 0.85 + 0.075 \cdot (d_i - 1), \quad d_i \in \{1,2,3,4,5\}$$

$$M_{t} = \text{clamp}_{[0, 1]}\Big( (1 - \alpha) M_{t-1} + \alpha \cdot \min(1.0,\; s_i \cdot w_i) \Big), \quad \alpha = 0.25$$

For initial cold-start stability ($1 \le N \le 4$), $M_t$ is computed as the difficulty-weighted mean of the $N$ attempts, transitioning smoothly to EWMA ($\alpha = 0.25$) from attempt $N = 5$ onward so recent learning improvements outweigh month-old mistakes.

### 5.3 Mastery Bands (Once $N \ge 5$)
- `needs_support` (*Dəstək lazımdır*): $M_t < 0.50$
- `developing` (*İnkişaf edir*): $0.50 \le M_t < 0.70$
- `proficient` (*Yaxşı mənimsəyib*): $0.70 \le M_t < 0.88$
- `mastered` (*Tam mənimsəyib*): $M_t \ge 0.88$

### 5.4 Personalized Weekly Roadmap & Monthly Plain-AZ Insights
1. **Deterministic Roadmap Selector:** Every week (or after 15+ new attempts), a pure SQL/TS rule engine ranks up to 3 target topics for the student:
   - Priority 1: Prerequisite topic in `needs_support` blocking current class unit.
   - Priority 2: Due items in `spaced_repetition_queue` (**Boss Round** clearance).
   - Priority 3: Current teacher-assigned topic in `developing` band.
2. **AI Narrative Layer:** Only *after* code builds the exact numbers and selected roadmap topics, the anonymized JSON summary is sent through `LlmProvider.narrateAggregatedInsight()` to generate a 3–4 sentence encouraging Azerbaijani note for the Parent/Teacher—and stored alongside the deterministic numbers.

```mermaid
flowchart TD
    Attempt["Verified QuestionAttempt Committed"] --> Engine["Deterministic Mastery Engine (Backend TS)"]
    Engine --> UpdateM[("student_topic_mastery (EWMA + N >= 5 Threshold)")]
    Attempt -->|"If Incorrect"| SRQ[("spaced_repetition_queue (Leitner Box 1 -> Boss Round)")]
    Attempt -->|"If Boss Retry Correct"| PromoteSRQ["Advance Leitner Box (1d -> 3d -> 7d -> 21d)"]
    UpdateM --> ClassDash["Real-Time Teacher Class Heatmap (Pure SQL Aggregation)"]
    UpdateM --> Roadmap["Rule-Based Weekly Roadmap Builder (Prerequisite Graph + Weak Topics)"]
    UpdateM --> MonthlyBatch["Monthly Snapshot Aggregator (Numbers Only)"]
    MonthlyBatch --> Anon["Strip All IDs & Names (PII-Zero Summary)"]
    Anon --> LLMNarrate["LLM Plain-Azerbaijani Narrator"]
    LLMNarrate --> ParentReport["Parent & Teacher Monthly Insight Card (Template Interpolates Child Name Locally)"]
```
