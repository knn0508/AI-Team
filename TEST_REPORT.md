# EduQuest — Phase 4 Test Report

> **Executed:** 2026-12-21
> **Database Under Test:** Live Docker `postgres:16-alpine` (`eduquest-postgres` on `127.0.0.1:5435`)
> **AI Provider Under Test:** Mocked `AiQuestionProvider` (no paid external API calls executed)

## Automated Suite Summary (`npm test`)
- **Test Files:** `4 passed (4)`
- **Total Tests:** `26 passed (26)`
- **TypeScript (`npm run typecheck`):** `0 errors` across `@eduquest/shared`, `@eduquest/api`, `@eduquest/web`
- **ESLint (`npm run lint`):** `0 errors, 0 warnings`
- **Production Build (`npm run build`):** Passed cleanly (`vite v6.4.6`, zero chunk warnings) + rebuilt `apps/api/vercel.mjs`

## Coverage by Test Suite
1. **`packages/shared/src/questions.test.ts` (4 tests):**
   - Safe math expression evaluation (fractions, percentages, decimals, parentheses, powers, division by zero, rejects arbitrary code like `process.exit(1)` without `eval()`).
   - Equality verification (`2/4 = 1/2` true, `2/4 = 1/3` false).
   - MCQ validator catches duplicate options, equivalent multiple correct options (`3/4` vs `0.75`), and wrong proposed answers.
   - Numeric, True/False, and Short Answer validation + AI max batch limit check (`AI_QUESTION_MAX_BATCH = 15`).
2. **`packages/shared/src/schemas.test.ts` (7 tests):** Phase 2 & Phase 3 schema regression suite.
3. **`apps/api/src/app.test.ts` (6 live PG16 integration tests):**
   - **Schema Parity:** 100% table & column parity verified after migrations `001`–`005`.
   - Phases 2 & 3 auth, RBAC, classroom privacy, PIN collision retry, and room lifecycle regressions.
   - **Phase 4 End-to-End (with mocked AI provider):**
     - Unconfigured AI provider returns honest `503` (never fakes AI data).
     - Mocked generation creates `pending_review` drafts only (never auto-approved); valid math draft marked `valid`, incorrect math draft marked `invalid`.
     - Cross-teacher `403` approval block; student `403` draft access block.
     - Teacher edits, approves (creates immutable v1), rejects invalid draft with reason.
     - Editing approved question increments `version` to `2` and preserves both snapshots in `question_versions`.
     - `GET /api/v1/student/questions` returns approved questions ONLY with **zero** `answerKeyPayload`, `correctOptionId`, `explanationAz`, or rejected drafts.
     - `POST /api/v1/student/questions/:questionId/check` verifies right/wrong answers strictly server-side.
4. **`apps/web/src/App.test.tsx` (9 tests):** Landing page, auth/RBAC, teacher shell, and `/teacher/questions` Question Bank & AI Studio rendering.

## Honest Verification Note
- External paid AI providers (`openai`, `gemini`, `anthropic`) were **NOT** called against live vendor APIs; automated tests used a mocked `AiQuestionProvider` and verified `503` behavior when `AI_PROVIDER=none`.
- Live PostgreSQL 16 verification ran against Docker `eduquest-postgres` (`127.0.0.1:5435`).
