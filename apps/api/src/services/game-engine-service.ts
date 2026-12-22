import {
  GAME_CATALOG,
  GAME_SCORING_CONFIG,
  type GameAnswerFeedbackDto,
  type GameResultDto,
  type GameSessionDto,
  type GameSessionQuestionItemDto,
  type GameSessionState,
  type MistakeBankOverviewDto,
  type MistakeReviewStatus,
  type QuestionOptionDto,
  type QuestionType,
  type SinglePlayerGameState,
  type SinglePlayerGameType,
  type StartGameSessionInput,
  type StudentDashboardSummaryDto,
  type SubmitGameAnswerInput,
} from '@eduquest/shared';
import type { DbAdapter, DbTransactionClient } from '../db/client.js';
import { AppError } from '../errors/app-error.js';

function parsePublicPayload(raw: unknown): {
  promptAz: string;
  options?: QuestionOptionDto[];
  unitAz?: string;
} {
  if (!raw || typeof raw !== 'object') return { promptAz: '' };
  const obj = raw as Record<string, unknown>;
  return {
    promptAz: typeof obj.promptAz === 'string' ? obj.promptAz : '',
    options: Array.isArray(obj.options) ? (obj.options as QuestionOptionDto[]) : undefined,
    unitAz: typeof obj.unitAz === 'string' ? obj.unitAz : undefined,
  };
}

function evaluateAnswer(
  questionType: string,
  answerKeyRaw: unknown,
  input: SubmitGameAnswerInput
): boolean {
  const key = (answerKeyRaw ?? {}) as Record<string, unknown>;
  if (questionType === 'mcq') {
    return (
      typeof input.submittedOptionId === 'string' &&
      input.submittedOptionId.trim() === String(key.correctOptionId ?? '')
    );
  }
  if (questionType === 'true_false') {
    if (typeof input.submittedBoolean === 'boolean' && typeof key.booleanValue === 'boolean') {
      return input.submittedBoolean === key.booleanValue;
    }
    if (typeof input.submittedOptionId === 'string') {
      return input.submittedOptionId.trim() === String(key.correctOptionId ?? '');
    }
    return false;
  }
  if (questionType === 'numeric') {
    const expected = typeof key.numericValue === 'number' ? key.numericValue : NaN;
    const tol = typeof key.tolerance === 'number' ? key.tolerance : 0.001;
    if (typeof input.submittedNumeric === 'number' && Number.isFinite(expected)) {
      return Math.abs(input.submittedNumeric - expected) <= tol;
    }
    return false;
  }
  if (questionType === 'short_answer') {
    const accepted = Array.isArray(key.acceptedAnswers)
      ? key.acceptedAnswers.map((a) => String(a))
      : [];
    const caseSensitive = Boolean(key.caseSensitive);
    const submitted = (input.submittedText ?? '').trim();
    return accepted.some((ans) =>
      caseSensitive
        ? submitted === ans.trim()
        : submitted.toLocaleLowerCase('az') === ans.trim().toLocaleLowerCase('az')
    );
  }
  return false;
}

async function resolveStudentIdForUser(
  db: DbAdapter | DbTransactionClient,
  userId: string
): Promise<{ studentId: string; gradeLevel: number }> {
  const res = await db.query<{ student_id: string; grade_level: number }>(
    `SELECT student_id, grade_level FROM student_profiles WHERE user_id = $1 AND is_active = TRUE`,
    [userId]
  );
  const row = res.rows[0];
  if (!row) {
    throw new AppError('ERR_FORBIDDEN', 403, 'Aktiv şagird profili tapılmadı.');
  }
  return { studentId: row.student_id, gradeLevel: row.grade_level };
}

function mapResultRow(row: {
  result_id: string;
  session_id: string;
  game_type: string;
  total_questions: number;
  correct_answers: number;
  accuracy_percent: string | number;
  final_score: number;
  xp_earned: number;
  coins_earned: number;
  total_time_ms: number;
  max_streak: number;
  outcome: string;
  metadata: unknown;
  created_at: string;
}): GameResultDto {
  return {
    resultId: row.result_id,
    sessionId: row.session_id,
    gameType: row.game_type as SinglePlayerGameType,
    totalQuestions: row.total_questions,
    correctAnswers: row.correct_answers,
    accuracyPercent: Number(row.accuracy_percent),
    finalScore: row.final_score,
    xpEarned: row.xp_earned,
    coinsEarned: row.coins_earned,
    totalTimeMs: row.total_time_ms,
    maxStreak: row.max_streak,
    outcome: row.outcome as 'victory' | 'completed' | 'defeat',
    metadata: (row.metadata ?? {}) as Record<string, unknown>,
    createdAt: row.created_at,
  };
}

function buildInitialGameState(
  gameType: SinglePlayerGameType,
  questionCount: number
): SinglePlayerGameState {
  const base: SinglePlayerGameState = {
    currentScore: 0,
    correctCount: 0,
    answeredCount: 0,
    currentStreak: 0,
    maxStreak: 0,
    totalTimeMs: 0,
  };
  if (gameType === 'speed_race') {
    return { ...base, playerPosition: 0 };
  }
  if (gameType === 'boss_battle') {
    return {
      ...base,
      bossNameAz: 'Kəsrlər Qoruyucusu',
      bossHp: GAME_SCORING_CONFIG.bossMaxHp,
      bossMaxHp: GAME_SCORING_CONFIG.bossMaxHp,
    };
  }
  if (gameType === 'tower_defense') {
    return {
      ...base,
      castleHp: GAME_SCORING_CONFIG.towerDefenseCastleMaxHp,
      castleMaxHp: GAME_SCORING_CONFIG.towerDefenseCastleMaxHp,
      currentWave: 1,
      totalWaves: questionCount,
      towersBuilt: 0,
      towerLevel: 1,
      waveResults: [],
    };
  }
  return base;
}

async function selectApprovedQuestions(
  tx: DbTransactionClient,
  studentId: string,
  gameType: SinglePlayerGameType,
  input: StartGameSessionInput,
  desiredCount: number
): Promise<{ question_id: string; version: number; time_limit_sec: number }[]> {
  const picked: { question_id: string; version: number; time_limit_sec: number }[] = [];
  const pickedIds = new Set<string>();

  // Priority 1 for mistake_bank and boss_battle: unresolved Mistake Bank questions
  if (gameType === 'mistake_bank' || gameType === 'boss_battle') {
    const mRes = await tx.query<{
      question_id: string;
      version: number;
      time_limit_sec: number;
    }>(
      `SELECT q.question_id, q.version, q.time_limit_sec
       FROM student_mistakes sm
       JOIN questions q ON q.question_id = sm.question_id
       WHERE sm.student_id = $1
         AND sm.review_status <> 'mastered'
         AND q.status = 'approved'
         AND q.is_active = TRUE
       ORDER BY sm.next_review_at ASC, sm.mistake_count DESC
       LIMIT $2`,
      [studentId, desiredCount]
    );
    for (const r of mRes.rows) {
      picked.push(r);
      pickedIds.add(r.question_id);
    }
  }

  // Fallback/remaining approved questions (filtered by user config if provided)
  const remaining = desiredCount - picked.length;
  if (remaining > 0) {
    const params: unknown[] = [];
    const clauses: string[] = [`q.status = 'approved'`, `q.is_active = TRUE`];

    if (pickedIds.size > 0) {
      params.push([...pickedIds]);
      clauses.push(`NOT (q.question_id = ANY($${params.length}::uuid[]))`);
    }
    if (input.subjectSlug) {
      params.push(input.subjectSlug);
      clauses.push(`q.subject_slug = $${params.length}`);
    }
    if (input.topicId) {
      params.push(input.topicId);
      clauses.push(`q.topic_id = $${params.length}`);
    }
    if (input.difficulty) {
      params.push(input.difficulty);
      clauses.push(`q.difficulty = $${params.length}`);
    }
    if (input.gradeLevel) {
      params.push(input.gradeLevel);
      clauses.push(`q.grade_level = $${params.length}`);
    }

    params.push(remaining);
    const qRes = await tx.query<{
      question_id: string;
      version: number;
      time_limit_sec: number;
    }>(
      `SELECT q.question_id, q.version, q.time_limit_sec
       FROM questions q
       WHERE ${clauses.join(' AND ')}
       ORDER BY q.difficulty ASC, q.created_at ASC
       LIMIT $${params.length}`,
      params
    );
    for (const r of qRes.rows) {
      if (!pickedIds.has(r.question_id)) {
        picked.push(r);
        pickedIds.add(r.question_id);
      }
    }
  }

  // If still short due to narrow grade filter, fill from any approved questions (same subject if set)
  const stillNeeded = desiredCount - picked.length;
  if (stillNeeded > 0 && !input.topicId) {
    const params: unknown[] = [];
    const clauses: string[] = [`q.status = 'approved'`, `q.is_active = TRUE`];
    if (pickedIds.size > 0) {
      params.push([...pickedIds]);
      clauses.push(`NOT (q.question_id = ANY($${params.length}::uuid[]))`);
    }
    params.push(stillNeeded);
    const fallbackRes = await tx.query<{
      question_id: string;
      version: number;
      time_limit_sec: number;
    }>(
      `SELECT q.question_id, q.version, q.time_limit_sec
       FROM questions q
       WHERE ${clauses.join(' AND ')}
       ORDER BY q.created_at ASC
       LIMIT $${params.length}`,
      params
    );
    for (const r of fallbackRes.rows) {
      if (!pickedIds.has(r.question_id)) {
        picked.push(r);
        pickedIds.add(r.question_id);
      }
    }
  }

  return picked;
}

async function loadSessionDto(
  db: DbAdapter | DbTransactionClient,
  sessionId: string,
  studentId: string
): Promise<GameSessionDto> {
  const sRes = await db.query<{
    session_id: string;
    game_skin: string;
    status: string;
    student_id: string | null;
    game_state: unknown;
    created_at: string;
    started_at: string | null;
    finished_at: string | null;
  }>(
    `SELECT session_id, game_skin, status, student_id, game_state, created_at, started_at, finished_at
     FROM game_sessions
     WHERE session_id = $1`,
    [sessionId]
  );
  const session = sRes.rows[0];
  if (!session) throw new AppError('ERR_NOT_FOUND', 404, 'Oyun sessiyası tapılmadı.');
  if (session.student_id !== studentId) {
    throw new AppError('ERR_FORBIDDEN', 403, 'Bu oyun sessiyasına giriş icazəniz yoxdur.');
  }

  // STRICT SECURITY: NEVER select answer_key_payload or explanation_az here!
  const qRes = await db.query<{
    question_id: string;
    position: number;
    question_version: number;
    time_limit_sec: number;
    answered_at: string | null;
    is_correct: boolean | null;
    score_awarded: number;
    subject_slug: string;
    grade_level: number;
    topic_id: string;
    topic_title_az: string;
    difficulty: number;
    question_type: string;
    public_payload: unknown;
  }>(
    `SELECT gsq.question_id, gsq.position, gsq.question_version, gsq.time_limit_sec,
            gsq.answered_at, gsq.is_correct, gsq.score_awarded,
            COALESCE(q.subject_slug, ct.subject_slug) AS subject_slug,
            COALESCE(q.grade_level, ct.grade_level) AS grade_level,
            q.topic_id, ct.title_az AS topic_title_az,
            q.difficulty, q.question_type, q.public_payload
     FROM game_session_questions gsq
     JOIN questions q ON q.question_id = gsq.question_id
     JOIN curriculum_topics ct ON ct.topic_id = q.topic_id
     WHERE gsq.session_id = $1
     ORDER BY gsq.position ASC`,
    [sessionId]
  );

  const questions: GameSessionQuestionItemDto[] = qRes.rows.map((r) => {
    const pub = parsePublicPayload(r.public_payload);
    return {
      questionId: r.question_id,
      subjectSlug: r.subject_slug,
      gradeLevel: r.grade_level,
      topicId: r.topic_id,
      topicTitleAz: r.topic_title_az,
      difficulty: r.difficulty,
      questionType: r.question_type as QuestionType,
      promptAz: pub.promptAz,
      options: pub.options,
      unitAz: pub.unitAz,
      timeLimitSec: r.time_limit_sec,
      version: r.question_version,
      position: r.position,
      answered: r.answered_at !== null,
      isCorrect: r.is_correct,
      scoreAwarded: r.score_awarded,
    };
  });

  return {
    sessionId: session.session_id,
    gameType: session.game_skin as SinglePlayerGameType,
    status: session.status as GameSessionState,
    questions,
    gameState: (session.game_state ?? {}) as SinglePlayerGameState,
    createdAt: session.created_at,
    startedAt: session.started_at,
    finishedAt: session.finished_at,
  };
}

async function finalizeSessionTx(
  tx: DbTransactionClient,
  sessionId: string,
  studentId: string,
  gameType: SinglePlayerGameType,
  state: SinglePlayerGameState,
  totalQuestions: number
): Promise<GameResultDto> {
  // Check if result already exists (idempotency)
  const existing = await tx.query<{
    result_id: string;
    session_id: string;
    game_type: string;
    total_questions: number;
    correct_answers: number;
    accuracy_percent: string;
    final_score: number;
    xp_earned: number;
    coins_earned: number;
    total_time_ms: number;
    max_streak: number;
    outcome: string;
    metadata: unknown;
    created_at: string;
  }>(`SELECT * FROM game_results WHERE session_id = $1`, [sessionId]);
  if (existing.rows[0]) {
    return mapResultRow(existing.rows[0]);
  }

  const accuracy =
    totalQuestions > 0 ? Math.round((state.correctCount / totalQuestions) * 10000) / 100 : 0;

  let outcome: 'victory' | 'completed' | 'defeat' = 'completed';
  if (gameType === 'boss_battle') {
    outcome = (state.bossHp ?? 100) <= 0 ? 'victory' : 'completed';
  } else if (gameType === 'tower_defense') {
    outcome = (state.castleHp ?? 0) > 0 ? 'victory' : 'defeat';
  } else if (accuracy >= 60) {
    outcome = 'victory';
  }

  const xpEarned =
    GAME_SCORING_CONFIG.completionParticipationXp +
    state.correctCount * GAME_SCORING_CONFIG.perCorrectXp;
  const coinsEarned =
    state.correctCount * GAME_SCORING_CONFIG.coinsPerCorrect +
    (outcome === 'victory' ? GAME_SCORING_CONFIG.victoryBonusCoins : 0);

  const idempotencyKey = `session:${sessionId}:completion`;
  const txInsert = await tx.query<{ tx_id: string }>(
    `INSERT INTO student_wallet_transactions (student_id, session_id, xp_delta, coins_delta, reason, idempotency_key)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (idempotency_key) DO NOTHING
     RETURNING tx_id`,
    [studentId, sessionId, xpEarned, coinsEarned, `${gameType}_completed`, idempotencyKey]
  );

  if (txInsert.rows.length > 0) {
    await tx.query(
      `INSERT INTO student_wallets (student_id, total_xp, coins_balance, current_level, daily_streak, last_active_date)
       VALUES ($1, $2::bigint, $3::int, GREATEST(1, FLOOR($2::numeric / 200) + 1)::smallint, 1, CURRENT_DATE)
       ON CONFLICT (student_id) DO UPDATE
       SET total_xp = student_wallets.total_xp + $2::bigint,
           coins_balance = student_wallets.coins_balance + $3::int,
           current_level = GREATEST(1, FLOOR((student_wallets.total_xp + $2::bigint)::numeric / 200) + 1)::smallint,
           last_active_date = CURRENT_DATE,
           updated_at = NOW()`,
      [studentId, xpEarned, coinsEarned]
    );
  }

  await tx.query(
    `UPDATE game_sessions
     SET status = 'completed',
         game_state = $1::jsonb,
         finished_at = NOW(),
         ended_at = NOW(),
         updated_at = NOW()
     WHERE session_id = $2`,
    [JSON.stringify(state), sessionId]
  );

  const metadata = {
    bossHp: state.bossHp,
    castleHp: state.castleHp,
    towersBuilt: state.towersBuilt,
    towerLevel: state.towerLevel,
    waveResults: state.waveResults,
    playerPosition: state.playerPosition,
  };

  const inserted = await tx.query<{
    result_id: string;
    session_id: string;
    game_type: string;
    total_questions: number;
    correct_answers: number;
    accuracy_percent: string;
    final_score: number;
    xp_earned: number;
    coins_earned: number;
    total_time_ms: number;
    max_streak: number;
    outcome: string;
    metadata: unknown;
    created_at: string;
  }>(
    `INSERT INTO game_results (
       session_id, student_id, game_type, total_questions, correct_answers,
       accuracy_percent, final_score, xp_earned, coins_earned, total_time_ms,
       max_streak, outcome, metadata
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::jsonb)
     RETURNING *`,
    [
      sessionId,
      studentId,
      gameType,
      totalQuestions,
      state.correctCount,
      accuracy,
      state.currentScore,
      xpEarned,
      coinsEarned,
      state.totalTimeMs,
      state.maxStreak,
      outcome,
      JSON.stringify(metadata),
    ]
  );

  const row = inserted.rows[0];
  if (!row) throw new AppError('ERR_INTERNAL', 500);
  return mapResultRow(row);
}

async function updateMistakeBankTx(
  tx: DbTransactionClient,
  studentId: string,
  questionId: string,
  questionVersion: number,
  topicId: string,
  attemptId: string,
  submittedPayload: Record<string, unknown>,
  isCorrect: boolean
): Promise<void> {
  const existingRes = await tx.query<{
    mistake_id: string;
    mistake_count: number;
    successful_retries: number;
    review_status: MistakeReviewStatus;
  }>(
    `SELECT mistake_id, mistake_count, successful_retries, review_status
     FROM student_mistakes
     WHERE student_id = $1 AND question_id = $2
     FOR UPDATE`,
    [studentId, questionId]
  );
  const existing = existingRes.rows[0];

  if (!isCorrect) {
    if (!existing) {
      await tx.query(
        `INSERT INTO student_mistakes (
           student_id, question_id, question_version, topic_id, last_attempt_id,
           last_incorrect_answer, mistake_count, successful_retries, review_status,
           last_practiced_at, next_review_at
         )
         VALUES ($1, $2, $3, $4, $5, $6::jsonb, 1, 0, 'new', NOW(), NOW())`,
        [
          studentId,
          questionId,
          questionVersion,
          topicId,
          attemptId,
          JSON.stringify(submittedPayload),
        ]
      );
    } else {
      await tx.query(
        `UPDATE student_mistakes
         SET mistake_count = mistake_count + 1,
             successful_retries = 0,
             review_status = 'learning',
             last_attempt_id = $1,
             last_incorrect_answer = $2::jsonb,
             last_practiced_at = NOW(),
             next_review_at = NOW(),
             updated_at = NOW()
         WHERE mistake_id = $3`,
        [attemptId, JSON.stringify(submittedPayload), existing.mistake_id]
      );
    }
    return;
  }

  // If correct and the question exists in Mistake Bank, advance spaced review status
  if (existing && existing.review_status !== 'mastered') {
    const nextRetries = existing.successful_retries + 1;
    let nextStatus: MistakeReviewStatus = 'reviewing';
    let intervalHours: number = GAME_SCORING_CONFIG.mistakeReviewIntervalsHours.firstRetrySuccess;
    if (nextRetries === 2) {
      intervalHours = GAME_SCORING_CONFIG.mistakeReviewIntervalsHours.secondRetrySuccess;
    } else if (nextRetries >= 3) {
      nextStatus = 'mastered';
      intervalHours = GAME_SCORING_CONFIG.mistakeReviewIntervalsHours.thirdRetrySuccess;
    }

    await tx.query(
      `UPDATE student_mistakes
       SET successful_retries = $1,
           review_status = $2,
           last_practiced_at = NOW(),
           next_review_at = NOW() + ($3 || ' hours')::interval,
           updated_at = NOW()
       WHERE mistake_id = $4`,
      [nextRetries, nextStatus, String(intervalHours), existing.mistake_id]
    );
  }
}

export async function startSinglePlayerSession(
  db: DbAdapter,
  userId: string,
  gameType: SinglePlayerGameType,
  input: StartGameSessionInput
): Promise<GameSessionDto> {
  const catalog = GAME_CATALOG.find((g) => g.gameType === gameType);
  if (!catalog) {
    throw new AppError('ERR_VALIDATION', 400, 'Naməlum oyun rejimi.');
  }

  const { studentId } = await resolveStudentIdForUser(db, userId);
  const desiredCount = input.questionCount ?? catalog.defaultQuestionCount;
  const timeLimitSec = input.timeLimitSec ?? catalog.defaultTimeLimitSec;

  const sessionId = await db.withTransaction(async (tx) => {
    const questions = await selectApprovedQuestions(tx, studentId, gameType, input, desiredCount);
    if (questions.length === 0) {
      throw new AppError(
        'ERR_NOT_FOUND',
        404,
        'Seçilmiş filtrlərə uyğun təsdiqlənmiş sual tapılmadı.'
      );
    }

    const initialState = buildInitialGameState(gameType, questions.length);
    const mode = gameType === 'boss_battle' ? 'boss_round' : 'solo_practice';

    const sInsert = await tx.query<{ session_id: string }>(
      `INSERT INTO game_sessions (
         title, mode, game_skin, student_id, status, config, game_state, started_at
       )
       VALUES ($1, $2, $3, $4, 'in_progress', $5::jsonb, $6::jsonb, NOW())
       RETURNING session_id`,
      [
        catalog.titleAz,
        mode,
        gameType,
        studentId,
        JSON.stringify({
          gradeLevel: input.gradeLevel,
          subjectSlug: input.subjectSlug,
          topicId: input.topicId,
          difficulty: input.difficulty,
          questionCount: questions.length,
          timeLimitSec,
        }),
        JSON.stringify(initialState),
      ]
    );
    const createdSessionId = sInsert.rows[0]?.session_id;
    if (!createdSessionId) throw new AppError('ERR_INTERNAL', 500);

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q) continue;
      await tx.query(
        `INSERT INTO game_session_questions (session_id, question_id, position, question_version, time_limit_sec)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          createdSessionId,
          q.question_id,
          i + 1,
          q.version,
          Math.min(120, Math.max(10, timeLimitSec || q.time_limit_sec)),
        ]
      );
    }

    return createdSessionId;
  });

  return loadSessionDto(db, sessionId, studentId);
}

export async function getSinglePlayerSession(
  db: DbAdapter,
  userId: string,
  sessionId: string
): Promise<GameSessionDto> {
  const { studentId } = await resolveStudentIdForUser(db, userId);
  return loadSessionDto(db, sessionId, studentId);
}

export async function submitSinglePlayerAnswer(
  db: DbAdapter,
  userId: string,
  sessionId: string,
  input: SubmitGameAnswerInput
): Promise<GameAnswerFeedbackDto> {
  const { studentId } = await resolveStudentIdForUser(db, userId);

  return db.withTransaction(async (tx) => {
    const sRes = await tx.query<{
      session_id: string;
      student_id: string | null;
      game_skin: string;
      status: string;
      game_state: unknown;
    }>(
      `SELECT session_id, student_id, game_skin, status, game_state
       FROM game_sessions
       WHERE session_id = $1
       FOR UPDATE`,
      [sessionId]
    );
    const session = sRes.rows[0];
    if (!session) throw new AppError('ERR_NOT_FOUND', 404, 'Oyun sessiyası tapılmadı.');
    if (session.student_id !== studentId) {
      throw new AppError('ERR_FORBIDDEN', 403, 'Bu oyun sessiyasına giriş icazəniz yoxdur.');
    }
    if (session.status === 'abandoned' || session.status === 'expired') {
      throw new AppError(
        'ERR_CONFLICT',
        409,
        'Bu oyun sessiyası artıq bitirilib və ya tərk edilib.'
      );
    }

    const gsqRes = await tx.query<{
      position: number;
      question_version: number;
      time_limit_sec: number;
      answered_at: string | null;
      is_correct: boolean | null;
      score_awarded: number;
      question_type: string;
      topic_id: string;
      answer_key_payload: unknown;
      explanation_az: string | null;
    }>(
      `SELECT gsq.position, gsq.question_version, gsq.time_limit_sec,
              gsq.answered_at, gsq.is_correct, gsq.score_awarded,
              q.question_type, q.topic_id, q.answer_key_payload, q.explanation_az
       FROM game_session_questions gsq
       JOIN questions q ON q.question_id = gsq.question_id
       WHERE gsq.session_id = $1 AND gsq.question_id = $2
       FOR UPDATE`,
      [sessionId, input.questionId]
    );
    const gsq = gsqRes.rows[0];
    if (!gsq) {
      throw new AppError('ERR_VALIDATION', 400, 'Bu sual hazırkı oyun sessiyasına aid deyil.');
    }

    const state = {
      ...buildInitialGameState(session.game_skin as SinglePlayerGameType, 1),
      ...((session.game_state ?? {}) as SinglePlayerGameState),
    };

    // IDEMPOTENCY: Return stored verdict with zero duplicate attempt or reward
    if (gsq.answered_at !== null) {
      return {
        questionId: input.questionId,
        alreadyAnswered: true,
        isCorrect: Boolean(gsq.is_correct),
        scoreAwarded: gsq.score_awarded,
        speedBonus: 0,
        explanationAz: gsq.explanation_az,
        feedbackMessageAz: gsq.is_correct
          ? 'Bu suala artıq düzgün cavab vermisən.'
          : 'Bu sual artıq cavablandırılıb.',
        gameState: state,
        sessionCompleted: session.status === 'completed',
      };
    }

    const isCorrect = evaluateAnswer(gsq.question_type, gsq.answer_key_payload, input);
    const elapsedMs = Math.min(Math.max(0, input.elapsedMs ?? 0), gsq.time_limit_sec * 1000);

    let speedBonus = 0;
    if (isCorrect && gsq.time_limit_sec > 0) {
      const ratio = Math.max(0, 1 - elapsedMs / (gsq.time_limit_sec * 1000));
      speedBonus = Math.round(ratio * GAME_SCORING_CONFIG.maxSpeedBonusPoints);
    }
    const scoreAwarded = isCorrect
      ? GAME_SCORING_CONFIG.baseCorrectPoints + speedBonus
      : GAME_SCORING_CONFIG.incorrectPoints;

    const totalQRes = await tx.query<{ cnt: string }>(
      `SELECT COUNT(*)::text AS cnt FROM game_session_questions WHERE session_id = $1`,
      [sessionId]
    );
    const totalQuestions = Number(totalQRes.rows[0]?.cnt ?? 1);

    // Update authoritative state
    state.answeredCount += 1;
    state.totalTimeMs += elapsedMs;
    state.currentScore += scoreAwarded;

    if (isCorrect) {
      state.correctCount += 1;
      state.currentStreak += 1;
      state.maxStreak = Math.max(state.maxStreak, state.currentStreak);
    } else {
      state.currentStreak = 0;
    }

    const gameType = session.game_skin as SinglePlayerGameType;
    if (gameType === 'speed_race') {
      state.playerPosition = Math.min(100, Math.round((state.correctCount / totalQuestions) * 100));
    } else if (gameType === 'boss_battle') {
      if (isCorrect) {
        const damage =
          GAME_SCORING_CONFIG.bossDamageBase +
          (state.currentStreak >= 2 ? GAME_SCORING_CONFIG.bossStreakBonusDamage : 0);
        state.bossHp = Math.max(0, (state.bossHp ?? GAME_SCORING_CONFIG.bossMaxHp) - damage);
      }
    } else if (gameType === 'tower_defense') {
      const waveNum = state.answeredCount;
      state.currentWave = Math.min(totalQuestions, waveNum + 1);
      if (isCorrect) {
        state.towersBuilt = (state.towersBuilt ?? 0) + 1;
        state.towerLevel = Math.min(5, Math.floor((state.towersBuilt ?? 0) / 2) + 1);
      } else {
        state.castleHp = Math.max(
          0,
          (state.castleHp ?? GAME_SCORING_CONFIG.towerDefenseCastleMaxHp) -
            GAME_SCORING_CONFIG.towerDefenseWaveLeakDamage
        );
      }
      state.waveResults = [...(state.waveResults ?? []), { wave: waveNum, defended: isCorrect }];
    }

    await tx.query(
      `UPDATE game_session_questions
       SET answered_at = NOW(),
           is_correct = $1,
           score_awarded = $2,
           response_time_ms = $3
       WHERE session_id = $4 AND question_id = $5`,
      [isCorrect, scoreAwarded, elapsedMs, sessionId, input.questionId]
    );

    const submittedPayload = {
      optionId: input.submittedOptionId,
      numeric: input.submittedNumeric,
      text: input.submittedText,
      boolean: input.submittedBoolean,
    };

    const attemptRes = await tx.query<{ attempt_id: string }>(
      `INSERT INTO question_attempts (
         student_id, question_id, topic_id, session_id, is_boss_retry,
         submitted_answer, is_correct, response_time_ms
       )
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8)
       RETURNING attempt_id`,
      [
        studentId,
        input.questionId,
        gsq.topic_id,
        sessionId,
        gameType === 'boss_battle',
        JSON.stringify(submittedPayload),
        isCorrect,
        elapsedMs,
      ]
    );
    const attemptId = attemptRes.rows[0]?.attempt_id;
    if (attemptId) {
      await updateMistakeBankTx(
        tx,
        studentId,
        input.questionId,
        gsq.question_version,
        gsq.topic_id,
        attemptId,
        submittedPayload,
        isCorrect
      );
    }

    // Check auto-completion conditions
    const bossDefeated = gameType === 'boss_battle' && (state.bossHp ?? 1) <= 0;
    const castleFallen = gameType === 'tower_defense' && (state.castleHp ?? 1) <= 0;
    const allAnswered = state.answeredCount >= totalQuestions;
    const sessionCompleted = bossDefeated || castleFallen || allAnswered;

    let result: GameResultDto | undefined;
    if (sessionCompleted) {
      result = await finalizeSessionTx(tx, sessionId, studentId, gameType, state, totalQuestions);
    } else {
      await tx.query(
        `UPDATE game_sessions SET game_state = $1::jsonb, updated_at = NOW() WHERE session_id = $2`,
        [JSON.stringify(state), sessionId]
      );
    }

    return {
      questionId: input.questionId,
      alreadyAnswered: false,
      isCorrect,
      scoreAwarded,
      speedBonus,
      explanationAz: gsq.explanation_az,
      feedbackMessageAz: isCorrect
        ? 'Əla! Düzgün cavab verdin. İrəliləyirsən!'
        : 'Bu dəfə alınmadı. Gəlin düzgün cavabı öyrənək.',
      gameState: state,
      sessionCompleted,
      result,
    };
  });
}

export async function completeSinglePlayerSession(
  db: DbAdapter,
  userId: string,
  sessionId: string
): Promise<GameResultDto> {
  const { studentId } = await resolveStudentIdForUser(db, userId);

  return db.withTransaction(async (tx) => {
    const sRes = await tx.query<{
      student_id: string | null;
      game_skin: string;
      status: string;
      game_state: unknown;
    }>(
      `SELECT student_id, game_skin, status, game_state
       FROM game_sessions
       WHERE session_id = $1
       FOR UPDATE`,
      [sessionId]
    );
    const session = sRes.rows[0];
    if (!session) throw new AppError('ERR_NOT_FOUND', 404, 'Oyun sessiyası tapılmadı.');
    if (session.student_id !== studentId) {
      throw new AppError('ERR_FORBIDDEN', 403, 'Bu oyun sessiyasına giriş icazəniz yoxdur.');
    }
    if (session.status === 'abandoned' || session.status === 'expired') {
      throw new AppError(
        'ERR_CONFLICT',
        409,
        'Tərk edilmiş sessiya tamamlana bilməz və mükafat qazandırmır.'
      );
    }

    const totalQRes = await tx.query<{ cnt: string }>(
      `SELECT COUNT(*)::text AS cnt FROM game_session_questions WHERE session_id = $1`,
      [sessionId]
    );
    const totalQuestions = Number(totalQRes.rows[0]?.cnt ?? 0);
    const state = {
      ...buildInitialGameState(session.game_skin as SinglePlayerGameType, totalQuestions),
      ...((session.game_state ?? {}) as SinglePlayerGameState),
    };
    return finalizeSessionTx(
      tx,
      sessionId,
      studentId,
      session.game_skin as SinglePlayerGameType,
      state,
      totalQuestions
    );
  });
}

export async function abandonSinglePlayerSession(
  db: DbAdapter,
  userId: string,
  sessionId: string
): Promise<void> {
  const { studentId } = await resolveStudentIdForUser(db, userId);
  const res = await db.query<{ status: string }>(
    `UPDATE game_sessions
     SET status = 'abandoned', ended_at = NOW(), updated_at = NOW()
     WHERE session_id = $1 AND student_id = $2 AND status IN ('created', 'in_progress', 'paused')
     RETURNING status`,
    [sessionId, studentId]
  );
  if (res.rows.length === 0) {
    throw new AppError('ERR_CONFLICT', 409, 'Sessiya tapılmadı və ya artıq yekunlaşdırılıb.');
  }
}

export async function listStudentGameResults(
  db: DbAdapter,
  userId: string
): Promise<GameResultDto[]> {
  const { studentId } = await resolveStudentIdForUser(db, userId);
  const res = await db.query<{
    result_id: string;
    session_id: string;
    game_type: string;
    total_questions: number;
    correct_answers: number;
    accuracy_percent: string;
    final_score: number;
    xp_earned: number;
    coins_earned: number;
    total_time_ms: number;
    max_streak: number;
    outcome: string;
    metadata: unknown;
    created_at: string;
  }>(`SELECT * FROM game_results WHERE student_id = $1 ORDER BY created_at DESC LIMIT 25`, [
    studentId,
  ]);
  return res.rows.map(mapResultRow);
}

export async function getStudentMistakeBankOverview(
  db: DbAdapter,
  userId: string
): Promise<MistakeBankOverviewDto> {
  const { studentId } = await resolveStudentIdForUser(db, userId);
  const res = await db.query<{
    mistake_id: string;
    question_id: string;
    topic_id: string;
    topic_title_az: string;
    prompt_az: string;
    question_type: string;
    mistake_count: number;
    successful_retries: number;
    review_status: string;
    last_practiced_at: string | null;
    next_review_at: string;
    is_due: boolean;
  }>(
    `SELECT sm.mistake_id, sm.question_id, sm.topic_id, ct.title_az AS topic_title_az,
            q.public_payload->>'promptAz' AS prompt_az, q.question_type,
            sm.mistake_count, sm.successful_retries, sm.review_status,
            sm.last_practiced_at, sm.next_review_at,
            (sm.review_status <> 'mastered' AND sm.next_review_at <= NOW()) AS is_due
     FROM student_mistakes sm
     JOIN questions q ON q.question_id = sm.question_id
     JOIN curriculum_topics ct ON ct.topic_id = sm.topic_id
     WHERE sm.student_id = $1
     ORDER BY is_due DESC, sm.next_review_at ASC
     LIMIT 100`,
    [studentId]
  );

  const topicAgg = new Map<
    string,
    { topicId: string; topicTitleAz: string; mistakeCount: number }
  >();
  let dueCount = 0;
  let masteredCount = 0;

  for (const r of res.rows) {
    if (r.is_due) dueCount++;
    if (r.review_status === 'mastered') masteredCount++;
    const cur = topicAgg.get(r.topic_id) ?? {
      topicId: r.topic_id,
      topicTitleAz: r.topic_title_az,
      mistakeCount: 0,
    };
    cur.mistakeCount += r.mistake_count;
    topicAgg.set(r.topic_id, cur);
  }

  return {
    totalMistakes: res.rows.length,
    dueCount,
    masteredCount,
    weakTopics: [...topicAgg.values()].sort((a, b) => b.mistakeCount - a.mistakeCount).slice(0, 4),
    items: res.rows.map((r) => ({
      mistakeId: r.mistake_id,
      questionId: r.question_id,
      topicId: r.topic_id,
      topicTitleAz: r.topic_title_az,
      promptAz: r.prompt_az ?? '',
      questionType: r.question_type,
      mistakeCount: r.mistake_count,
      successfulRetries: r.successful_retries,
      reviewStatus: r.review_status as MistakeReviewStatus,
      lastPracticedAt: r.last_practiced_at,
      nextReviewAt: r.next_review_at,
      isDue: Boolean(r.is_due),
    })),
  };
}

export async function getStudentDashboardSummary(
  db: DbAdapter,
  userId: string
): Promise<StudentDashboardSummaryDto> {
  const { studentId } = await resolveStudentIdForUser(db, userId);

  const [walletRes, dueRes, activeRes, resultsRes, bestRes] = await Promise.all([
    db.query<{
      total_xp: string;
      coins_balance: number;
      current_level: number;
      daily_streak: number;
    }>(
      `SELECT total_xp::text, coins_balance, current_level, daily_streak
       FROM student_wallets WHERE student_id = $1`,
      [studentId]
    ),
    db.query<{ cnt: string }>(
      `SELECT COUNT(*)::text AS cnt
       FROM student_mistakes
       WHERE student_id = $1 AND review_status <> 'mastered' AND next_review_at <= NOW()`,
      [studentId]
    ),
    db.query<{ session_id: string; game_skin: string; game_state: unknown; total_q: string }>(
      `SELECT gs.session_id, gs.game_skin, gs.game_state,
              (SELECT COUNT(*)::text FROM game_session_questions gsq WHERE gsq.session_id = gs.session_id) AS total_q
       FROM game_sessions gs
       WHERE gs.student_id = $1 AND gs.status = 'in_progress'
       ORDER BY gs.updated_at DESC
       LIMIT 1`,
      [studentId]
    ),
    db.query<{
      result_id: string;
      session_id: string;
      game_type: string;
      total_questions: number;
      correct_answers: number;
      accuracy_percent: string;
      final_score: number;
      xp_earned: number;
      coins_earned: number;
      total_time_ms: number;
      max_streak: number;
      outcome: string;
      metadata: unknown;
      created_at: string;
    }>(`SELECT * FROM game_results WHERE student_id = $1 ORDER BY created_at DESC LIMIT 5`, [
      studentId,
    ]),
    db.query<{ best: number | null }>(
      `SELECT MAX(final_score) AS best FROM game_results WHERE student_id = $1`,
      [studentId]
    ),
  ]);

  const w = walletRes.rows[0];
  const active = activeRes.rows[0];
  const activeState = (active?.game_state ?? {}) as SinglePlayerGameState;

  return {
    wallet: {
      totalXp: Number(w?.total_xp ?? 0),
      coinsBalance: w?.coins_balance ?? 0,
      currentLevel: w?.current_level ?? 1,
      dailyStreak: w?.daily_streak ?? 0,
    },
    mistakesDueCount: Number(dueRes.rows[0]?.cnt ?? 0),
    activeSession: active
      ? {
          sessionId: active.session_id,
          gameType: active.game_skin as SinglePlayerGameType,
          answeredCount: activeState.answeredCount ?? 0,
          totalQuestions: Number(active.total_q),
        }
      : null,
    recentResults: resultsRes.rows.map(mapResultRow),
    bestScore: bestRes.rows[0]?.best ?? 0,
  };
}
