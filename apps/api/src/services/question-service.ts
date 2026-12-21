import {
  draftPayloadSchema,
  validateQuestionDraft,
  type ApproveDraftInput,
  type CheckAnswerInput,
  type GenerateQuestionsInput,
  type QuestionBankStatsDto,
  type QuestionDraftDto,
  type QuestionFilterMetadataDto,
  type QuestionFilterQuery,
  type QuestionOptionDto,
  type QuestionStatus,
  type QuestionType,
  type StudentPublicQuestionDto,
  type TeacherQuestionDto,
  type UpdateDraftInput,
  type UpdateQuestionInput,
  type ValidationStatus,
} from '@eduquest/shared';
import type { LoadedAppEnv } from '../config/env.js';
import type { DbAdapter } from '../db/client.js';
import { AppError } from '../errors/app-error.js';
import { resolveAiProvider, type AiQuestionProvider } from './ai-provider.js';

function mapDraftRow(row: {
  draft_id: string;
  topic_id: string;
  topic_title_az: string;
  grade_level: number;
  subject_slug: string;
  subtopic_az: string | null;
  difficulty: number;
  question_type: string;
  draft_payload: unknown;
  math_verifier_passed: boolean;
  math_verifier_notes: string | null;
  validation_status: string;
  llm_provider: string;
  prompt_version: string;
  review_status: string;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}): QuestionDraftDto {
  const payload = draftPayloadSchema.parse(row.draft_payload);
  return {
    draftId: row.draft_id,
    topicId: row.topic_id,
    topicTitleAz: row.topic_title_az,
    gradeLevel: row.grade_level,
    subjectSlug: row.subject_slug,
    subtopicAz: row.subtopic_az,
    difficulty: row.difficulty,
    questionType: row.question_type as QuestionType,
    draftPayload: payload,
    mathVerifierPassed: row.math_verifier_passed,
    mathVerifierNotes: row.math_verifier_notes,
    validationStatus: row.validation_status as ValidationStatus,
    llmProvider: row.llm_provider,
    promptVersion: row.prompt_version,
    reviewStatus: row.review_status,
    rejectionReason: row.rejection_reason,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function parsePublicPayload(raw: unknown): {
  promptAz: string;
  options?: QuestionOptionDto[];
  unitAz?: string;
} {
  if (!raw || typeof raw !== 'object') {
    return { promptAz: '' };
  }
  const obj = raw as Record<string, unknown>;
  return {
    promptAz: typeof obj.promptAz === 'string' ? obj.promptAz : '',
    options: Array.isArray(obj.options) ? (obj.options as QuestionOptionDto[]) : undefined,
    unitAz: typeof obj.unitAz === 'string' ? obj.unitAz : undefined,
  };
}

export async function getQuestionFilterMetadata(db: DbAdapter): Promise<QuestionFilterMetadataDto> {
  const [subjectsRes, topicsRes, objectivesRes] = await Promise.all([
    db.query<{ subject_slug: string; name_az: string }>(
      `SELECT subject_slug, name_az FROM curriculum_subjects ORDER BY name_az ASC`
    ),
    db.query<{
      topic_id: string;
      subject_slug: string;
      grade_level: number;
      standard_code: string;
      title_az: string;
      reference_status: string;
    }>(
      `SELECT topic_id, subject_slug, grade_level, standard_code, title_az, reference_status
       FROM curriculum_topics
       ORDER BY grade_level ASC, subject_slug ASC, sort_order ASC`
    ),
    db.query<{
      objective_id: string;
      topic_id: string;
      title_az: string;
      source_type: string;
    }>(
      `SELECT objective_id, topic_id, title_az, source_type
       FROM learning_objectives
       ORDER BY created_at ASC`
    ),
  ]);

  return {
    subjects: subjectsRes.rows.map((s) => ({ subjectSlug: s.subject_slug, nameAz: s.name_az })),
    grades: [5, 6, 7, 8, 9, 10, 11],
    topics: topicsRes.rows.map((t) => ({
      topicId: t.topic_id,
      subjectSlug: t.subject_slug,
      gradeLevel: t.grade_level,
      standardCode: t.standard_code,
      titleAz: t.title_az,
      referenceStatus: t.reference_status,
    })),
    learningObjectives: objectivesRes.rows.map((o) => ({
      objectiveId: o.objective_id,
      topicId: o.topic_id,
      titleAz: o.title_az,
      sourceType: o.source_type,
    })),
  };
}

export async function getQuestionBankStats(
  db: DbAdapter,
  teacherUserId: string,
  isAdmin: boolean
): Promise<QuestionBankStatsDto> {
  const qStats = await db.query<{ status: string; cnt: string }>(
    isAdmin
      ? `SELECT status, COUNT(*)::text AS cnt FROM questions GROUP BY status`
      : `SELECT status, COUNT(*)::text AS cnt
         FROM questions
         WHERE author_user_id = $1 OR visibility_scope IN ('global_verified', 'school_shared')
         GROUP BY status`,
    isAdmin ? [] : [teacherUserId]
  );

  const dStats = await db.query<{ review_status: string; cnt: string }>(
    isAdmin
      ? `SELECT review_status, COUNT(*)::text AS cnt FROM ai_question_drafts GROUP BY review_status`
      : `SELECT review_status, COUNT(*)::text AS cnt
         FROM ai_question_drafts
         WHERE requested_by_user_id = $1
         GROUP BY review_status`,
    isAdmin ? [] : [teacherUserId]
  );

  const qMap = new Map(qStats.rows.map((r) => [r.status, Number(r.cnt)]));
  const dMap = new Map(dStats.rows.map((r) => [r.review_status, Number(r.cnt)]));

  return {
    approvedCount: qMap.get('approved') ?? 0,
    draftCount: dMap.get('draft') ?? 0,
    pendingReviewCount: dMap.get('pending_review') ?? 0,
    rejectedCount: dMap.get('rejected') ?? 0,
    archivedCount: qMap.get('archived') ?? 0,
  };
}

export async function generateQuestionDrafts(
  db: DbAdapter,
  env: LoadedAppEnv,
  teacherUserId: string,
  input: GenerateQuestionsInput,
  providerOverride?: AiQuestionProvider
): Promise<QuestionDraftDto[]> {
  const topicRes = await db.query<{
    topic_id: string;
    subject_slug: string;
    subject_name_az: string;
    grade_level: number;
    title_az: string;
  }>(
    `SELECT ct.topic_id, ct.subject_slug, cs.name_az AS subject_name_az, ct.grade_level, ct.title_az
     FROM curriculum_topics ct
     JOIN curriculum_subjects cs ON cs.subject_slug = ct.subject_slug
     WHERE ct.topic_id = $1`,
    [input.topicId]
  );
  const topic = topicRes.rows[0];
  if (!topic) {
    throw new AppError('ERR_NOT_FOUND', 404, 'Seçilmiş mövzu tapılmadı.');
  }
  if (topic.grade_level !== input.gradeLevel || topic.subject_slug !== input.subjectSlug) {
    throw new AppError(
      'ERR_VALIDATION',
      400,
      'Seçilmiş mövzu göstərilən sinif və ya fənnə uyğun gəlmir.'
    );
  }

  let learningObjectiveAz: string | undefined;
  if (input.learningObjectiveId) {
    const objRes = await db.query<{ title_az: string }>(
      `SELECT title_az FROM learning_objectives WHERE objective_id = $1 AND topic_id = $2`,
      [input.learningObjectiveId, topic.topic_id]
    );
    if (!objRes.rows[0]) {
      throw new AppError('ERR_VALIDATION', 400, 'Təlim nəticəsi seçilmiş mövzuya aid deyil.');
    }
    learningObjectiveAz = objRes.rows[0].title_az;
  }

  const provider = providerOverride ?? resolveAiProvider(env);
  const generated = await provider.generate({
    input,
    subjectNameAz: topic.subject_name_az,
    topicTitleAz: topic.title_az,
    learningObjectiveAz,
  });

  const saved: QuestionDraftDto[] = [];
  await db.withTransaction(async (tx) => {
    for (const draftPayload of generated.questions) {
      const validation = validateQuestionDraft(
        input.questionType,
        draftPayload,
        topic.subject_slug
      );

      const meta = {
        model: generated.model,
        durationMs: generated.durationMs,
        language: input.language,
      };

      const inserted = await tx.query<{
        draft_id: string;
        topic_id: string;
        grade_level: number;
        subject_slug: string;
        subtopic_az: string | null;
        difficulty: number;
        question_type: string;
        draft_payload: unknown;
        math_verifier_passed: boolean;
        math_verifier_notes: string | null;
        validation_status: string;
        llm_provider: string;
        prompt_version: string;
        review_status: string;
        rejection_reason: string | null;
        created_at: string;
        updated_at: string;
      }>(
        `INSERT INTO ai_question_drafts (
           requested_by_user_id, topic_id, grade_level, subject_slug, subtopic_az,
           learning_objective_id, difficulty, question_type, draft_payload,
           math_verifier_passed, math_verifier_notes, validation_status,
           llm_provider, prompt_version, generation_meta, review_status
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10, $11, $12, $13, $14, $15::jsonb, 'pending_review')
         RETURNING draft_id, topic_id, grade_level, subject_slug, subtopic_az,
                   difficulty, question_type, draft_payload, math_verifier_passed,
                   math_verifier_notes, validation_status, llm_provider, prompt_version,
                   review_status, rejection_reason, created_at, updated_at`,
        [
          teacherUserId,
          topic.topic_id,
          topic.grade_level,
          topic.subject_slug,
          input.subtopicAz ?? null,
          input.learningObjectiveId ?? null,
          input.difficulty,
          input.questionType,
          JSON.stringify(draftPayload),
          validation.passed,
          validation.notes.join(' '),
          validation.status,
          generated.provider,
          generated.promptVersion,
          JSON.stringify(meta),
        ]
      );

      const row = inserted.rows[0];
      if (row) {
        saved.push(mapDraftRow({ ...row, topic_title_az: topic.title_az }));
      }
    }
  });

  return saved;
}

export async function listTeacherDrafts(
  db: DbAdapter,
  teacherUserId: string,
  isAdmin: boolean,
  status?: string
): Promise<QuestionDraftDto[]> {
  const params: unknown[] = [];
  const clauses: string[] = [];

  if (!isAdmin) {
    params.push(teacherUserId);
    clauses.push(`d.requested_by_user_id = $${params.length}`);
  }
  if (status) {
    params.push(status);
    clauses.push(`d.review_status = $${params.length}`);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const res = await db.query<{
    draft_id: string;
    topic_id: string;
    topic_title_az: string;
    grade_level: number;
    subject_slug: string;
    subtopic_az: string | null;
    difficulty: number;
    question_type: string;
    draft_payload: unknown;
    math_verifier_passed: boolean;
    math_verifier_notes: string | null;
    validation_status: string;
    llm_provider: string;
    prompt_version: string;
    review_status: string;
    rejection_reason: string | null;
    created_at: string;
    updated_at: string;
  }>(
    `SELECT d.draft_id, d.topic_id, ct.title_az AS topic_title_az,
            COALESCE(d.grade_level, ct.grade_level) AS grade_level,
            COALESCE(d.subject_slug, ct.subject_slug) AS subject_slug,
            d.subtopic_az, d.difficulty, d.question_type, d.draft_payload,
            d.math_verifier_passed, d.math_verifier_notes, d.validation_status,
            d.llm_provider, d.prompt_version, d.review_status, d.rejection_reason,
            d.created_at, d.updated_at
     FROM ai_question_drafts d
     JOIN curriculum_topics ct ON ct.topic_id = d.topic_id
     ${whereSql}
     ORDER BY d.created_at DESC
     LIMIT 100`,
    params
  );

  return res.rows.map(mapDraftRow);
}

export async function getTeacherDraftById(
  db: DbAdapter,
  teacherUserId: string,
  isAdmin: boolean,
  draftId: string
): Promise<QuestionDraftDto> {
  const res = await db.query<{
    draft_id: string;
    requested_by_user_id: string;
    topic_id: string;
    topic_title_az: string;
    grade_level: number;
    subject_slug: string;
    subtopic_az: string | null;
    difficulty: number;
    question_type: string;
    draft_payload: unknown;
    math_verifier_passed: boolean;
    math_verifier_notes: string | null;
    validation_status: string;
    llm_provider: string;
    prompt_version: string;
    review_status: string;
    rejection_reason: string | null;
    created_at: string;
    updated_at: string;
  }>(
    `SELECT d.draft_id, d.requested_by_user_id, d.topic_id, ct.title_az AS topic_title_az,
            COALESCE(d.grade_level, ct.grade_level) AS grade_level,
            COALESCE(d.subject_slug, ct.subject_slug) AS subject_slug,
            d.subtopic_az, d.difficulty, d.question_type, d.draft_payload,
            d.math_verifier_passed, d.math_verifier_notes, d.validation_status,
            d.llm_provider, d.prompt_version, d.review_status, d.rejection_reason,
            d.created_at, d.updated_at
     FROM ai_question_drafts d
     JOIN curriculum_topics ct ON ct.topic_id = d.topic_id
     WHERE d.draft_id = $1`,
    [draftId]
  );

  const row = res.rows[0];
  if (!row) throw new AppError('ERR_NOT_FOUND', 404, 'Sual qaralaması tapılmadı.');
  if (!isAdmin && row.requested_by_user_id !== teacherUserId) {
    throw new AppError('ERR_FORBIDDEN', 403, 'Bu qaralamaya giriş icazəniz yoxdur.');
  }
  return mapDraftRow(row);
}

export async function updateTeacherDraft(
  db: DbAdapter,
  teacherUserId: string,
  isAdmin: boolean,
  draftId: string,
  input: UpdateDraftInput
): Promise<QuestionDraftDto> {
  const existing = await getTeacherDraftById(db, teacherUserId, isAdmin, draftId);
  if (existing.reviewStatus === 'approved' || existing.reviewStatus === 'edited_approved') {
    throw new AppError(
      'ERR_CONFLICT',
      409,
      'Artıq təsdiqlənmiş qaralamanı dəyişmək olmaz. Təsdiqlənmiş sualı redaktə edin.'
    );
  }

  const mergedPayload = draftPayloadSchema.parse({
    ...existing.draftPayload,
    ...(input.draftPayload ?? {}),
  });
  const validation = validateQuestionDraft(
    existing.questionType,
    mergedPayload,
    existing.subjectSlug
  );

  const updated = await db.query<{
    draft_id: string;
    topic_id: string;
    grade_level: number;
    subject_slug: string;
    subtopic_az: string | null;
    difficulty: number;
    question_type: string;
    draft_payload: unknown;
    math_verifier_passed: boolean;
    math_verifier_notes: string | null;
    validation_status: string;
    llm_provider: string;
    prompt_version: string;
    review_status: string;
    rejection_reason: string | null;
    created_at: string;
    updated_at: string;
  }>(
    `UPDATE ai_question_drafts
     SET draft_payload = $1::jsonb,
         difficulty = $2,
         subtopic_az = $3,
         math_verifier_passed = $4,
         math_verifier_notes = $5,
         validation_status = $6,
         updated_at = NOW()
     WHERE draft_id = $7
     RETURNING draft_id, topic_id, grade_level, subject_slug, subtopic_az,
               difficulty, question_type, draft_payload, math_verifier_passed,
               math_verifier_notes, validation_status, llm_provider, prompt_version,
               review_status, rejection_reason, created_at, updated_at`,
    [
      JSON.stringify(mergedPayload),
      input.difficulty ?? existing.difficulty,
      input.subtopicAz ?? existing.subtopicAz,
      validation.passed,
      validation.notes.join(' '),
      validation.status,
      draftId,
    ]
  );

  const row = updated.rows[0];
  if (!row) throw new AppError('ERR_INTERNAL', 500);
  return mapDraftRow({ ...row, topic_title_az: existing.topicTitleAz });
}

export async function approveTeacherDraft(
  db: DbAdapter,
  teacherUserId: string,
  isAdmin: boolean,
  draftId: string,
  input: ApproveDraftInput
): Promise<TeacherQuestionDto> {
  return db.withTransaction(async (tx) => {
    const res = await tx.query<{
      draft_id: string;
      requested_by_user_id: string;
      topic_id: string;
      subject_slug: string;
      grade_level: number;
      subtopic_az: string | null;
      learning_objective_id: string | null;
      difficulty: number;
      question_type: string;
      draft_payload: unknown;
      review_status: string;
      topic_title_az: string;
    }>(
      `SELECT d.draft_id, d.requested_by_user_id, d.topic_id,
              COALESCE(d.subject_slug, ct.subject_slug) AS subject_slug,
              COALESCE(d.grade_level, ct.grade_level) AS grade_level,
              d.subtopic_az, d.learning_objective_id, d.difficulty,
              d.question_type, d.draft_payload, d.review_status,
              ct.title_az AS topic_title_az
       FROM ai_question_drafts d
       JOIN curriculum_topics ct ON ct.topic_id = d.topic_id
       WHERE d.draft_id = $1
       FOR UPDATE`,
      [draftId]
    );
    const draft = res.rows[0];
    if (!draft) throw new AppError('ERR_NOT_FOUND', 404, 'Sual qaralaması tapılmadı.');
    if (!isAdmin && draft.requested_by_user_id !== teacherUserId) {
      throw new AppError('ERR_FORBIDDEN', 403, 'Bu qaralamanı təsdiqləmək icazəniz yoxdur.');
    }
    if (draft.review_status === 'approved' || draft.review_status === 'edited_approved') {
      throw new AppError('ERR_CONFLICT', 409, 'Bu qaralama artıq təsdiqlənib.');
    }

    const payload = draftPayloadSchema.parse(draft.draft_payload);
    const qType = draft.question_type as QuestionType;
    const publicPayload = {
      promptAz: payload.promptAz,
      options: payload.options,
      unitAz: payload.unitAz,
    };
    const answerKeyPayload = {
      correctOptionId: payload.correctOptionId,
      numericValue: payload.numericValue,
      tolerance: payload.tolerance,
      booleanValue: payload.booleanValue,
      acceptedAnswers: payload.acceptedAnswers,
      caseSensitive: payload.caseSensitive,
      mathExpression: payload.mathExpression,
    };

    const insertedQ = await tx.query<{
      question_id: string;
      created_at: string;
      updated_at: string;
    }>(
      `INSERT INTO questions (
         source_draft_id, author_user_id, approved_by_user_id, visibility_scope,
         topic_id, subject_slug, grade_level, subtopic_az, learning_objective_id,
         difficulty, question_type, status, public_payload, answer_key_payload,
         explanation_az, time_limit_sec, version
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'approved', $12::jsonb, $13::jsonb, $14, $15, 1)
       RETURNING question_id, created_at, updated_at`,
      [
        draft.draft_id,
        draft.requested_by_user_id,
        teacherUserId,
        input.visibilityScope,
        draft.topic_id,
        draft.subject_slug,
        draft.grade_level,
        draft.subtopic_az,
        draft.learning_objective_id,
        draft.difficulty,
        qType,
        JSON.stringify(publicPayload),
        JSON.stringify(answerKeyPayload),
        payload.explanationAz ?? null,
        payload.estimatedTimeSec ?? 45,
      ]
    );
    const qRow = insertedQ.rows[0];
    if (!qRow) throw new AppError('ERR_INTERNAL', 500);

    await tx.query(
      `INSERT INTO question_versions (
         question_id, version_number, public_payload, answer_key_payload,
         explanation_az, edited_by_user_id, change_summary
       )
       VALUES ($1, 1, $2::jsonb, $3::jsonb, $4, $5, $6)`,
      [
        qRow.question_id,
        JSON.stringify(publicPayload),
        JSON.stringify(answerKeyPayload),
        payload.explanationAz ?? null,
        teacherUserId,
        input.notes ?? 'Müəllim tərəfindən təsdiqləndi',
      ]
    );

    await tx.query(
      `UPDATE ai_question_drafts
       SET review_status = 'approved',
           reviewed_by_user_id = $1,
           reviewed_at = NOW(),
           updated_at = NOW()
       WHERE draft_id = $2`,
      [teacherUserId, draft.draft_id]
    );

    await tx.query(
      `INSERT INTO question_reviews (draft_id, question_id, reviewer_user_id, action, notes)
       VALUES ($1, $2, $3, 'approved', $4)`,
      [draft.draft_id, qRow.question_id, teacherUserId, input.notes ?? null]
    );

    return {
      questionId: qRow.question_id,
      subjectSlug: draft.subject_slug,
      gradeLevel: draft.grade_level,
      topicId: draft.topic_id,
      topicTitleAz: draft.topic_title_az,
      difficulty: draft.difficulty,
      questionType: qType,
      promptAz: publicPayload.promptAz,
      options: publicPayload.options,
      unitAz: publicPayload.unitAz,
      timeLimitSec: payload.estimatedTimeSec ?? 45,
      version: 1,
      authorUserId: draft.requested_by_user_id,
      approvedByUserId: teacherUserId,
      visibilityScope: input.visibilityScope,
      status: 'approved',
      subtopicAz: draft.subtopic_az,
      learningObjectiveId: draft.learning_objective_id,
      answerKeyPayload,
      explanationAz: payload.explanationAz ?? null,
      sourceDraftId: draft.draft_id,
      createdAt: qRow.created_at,
      updatedAt: qRow.updated_at,
    };
  });
}

export async function rejectTeacherDraft(
  db: DbAdapter,
  teacherUserId: string,
  isAdmin: boolean,
  draftId: string,
  reason: string
): Promise<QuestionDraftDto> {
  const existing = await getTeacherDraftById(db, teacherUserId, isAdmin, draftId);
  const res = await db.withTransaction(async (tx) => {
    const updated = await tx.query<{
      draft_id: string;
      topic_id: string;
      grade_level: number;
      subject_slug: string;
      subtopic_az: string | null;
      difficulty: number;
      question_type: string;
      draft_payload: unknown;
      math_verifier_passed: boolean;
      math_verifier_notes: string | null;
      validation_status: string;
      llm_provider: string;
      prompt_version: string;
      review_status: string;
      rejection_reason: string | null;
      created_at: string;
      updated_at: string;
    }>(
      `UPDATE ai_question_drafts
       SET review_status = 'rejected',
           reviewed_by_user_id = $1,
           reviewed_at = NOW(),
           rejection_reason = $2,
           updated_at = NOW()
       WHERE draft_id = $3
       RETURNING draft_id, topic_id, grade_level, subject_slug, subtopic_az,
                 difficulty, question_type, draft_payload, math_verifier_passed,
                 math_verifier_notes, validation_status, llm_provider, prompt_version,
                 review_status, rejection_reason, created_at, updated_at`,
      [teacherUserId, reason, draftId]
    );
    await tx.query(
      `INSERT INTO question_reviews (draft_id, reviewer_user_id, action, notes)
       VALUES ($1, $2, 'rejected', $3)`,
      [draftId, teacherUserId, reason]
    );
    return updated.rows[0];
  });

  if (!res) throw new AppError('ERR_INTERNAL', 500);
  return mapDraftRow({ ...res, topic_title_az: existing.topicTitleAz });
}

export async function listTeacherQuestions(
  db: DbAdapter,
  teacherUserId: string,
  isAdmin: boolean,
  query: QuestionFilterQuery
): Promise<{ items: TeacherQuestionDto[]; total: number; page: number; limit: number }> {
  const params: unknown[] = [];
  const clauses: string[] = [];

  if (!isAdmin) {
    params.push(teacherUserId);
    clauses.push(
      `(q.author_user_id = $${params.length} OR q.visibility_scope IN ('global_verified', 'school_shared'))`
    );
  }
  if (query.grade) {
    params.push(query.grade);
    clauses.push(`COALESCE(q.grade_level, ct.grade_level) = $${params.length}`);
  }
  if (query.subject) {
    params.push(query.subject);
    clauses.push(`COALESCE(q.subject_slug, ct.subject_slug) = $${params.length}`);
  }
  if (query.topicId) {
    params.push(query.topicId);
    clauses.push(`q.topic_id = $${params.length}`);
  }
  if (query.difficulty) {
    params.push(query.difficulty);
    clauses.push(`q.difficulty = $${params.length}`);
  }
  if (query.status) {
    params.push(query.status);
    clauses.push(`q.status = $${params.length}`);
  }
  if (query.questionType) {
    params.push(query.questionType);
    clauses.push(`q.question_type = $${params.length}`);
  }
  if (query.search && query.search.length > 0) {
    params.push(`%${query.search}%`);
    clauses.push(`q.public_payload->>'promptAz' ILIKE $${params.length}`);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const countRes = await db.query<{ cnt: string }>(
    `SELECT COUNT(*)::text AS cnt
     FROM questions q
     JOIN curriculum_topics ct ON ct.topic_id = q.topic_id
     ${whereSql}`,
    params
  );
  const total = Number(countRes.rows[0]?.cnt ?? 0);

  const offset = (query.page - 1) * query.limit;
  params.push(query.limit, offset);

  const rowsRes = await db.query<{
    question_id: string;
    source_draft_id: string | null;
    author_user_id: string;
    approved_by_user_id: string;
    visibility_scope: string;
    status: string;
    subject_slug: string;
    grade_level: number;
    topic_id: string;
    topic_title_az: string;
    subtopic_az: string | null;
    learning_objective_id: string | null;
    difficulty: number;
    question_type: string;
    public_payload: unknown;
    answer_key_payload: unknown;
    explanation_az: string | null;
    time_limit_sec: number;
    version: number;
    created_at: string;
    updated_at: string;
  }>(
    `SELECT q.question_id, q.source_draft_id, q.author_user_id, q.approved_by_user_id,
            q.visibility_scope, q.status,
            COALESCE(q.subject_slug, ct.subject_slug) AS subject_slug,
            COALESCE(q.grade_level, ct.grade_level) AS grade_level,
            q.topic_id, ct.title_az AS topic_title_az, q.subtopic_az,
            q.learning_objective_id, q.difficulty, q.question_type,
            q.public_payload, q.answer_key_payload, q.explanation_az,
            q.time_limit_sec, q.version, q.created_at, q.updated_at
     FROM questions q
     JOIN curriculum_topics ct ON ct.topic_id = q.topic_id
     ${whereSql}
     ORDER BY q.created_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  return {
    items: rowsRes.rows.map((r) => {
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
        version: r.version,
        authorUserId: r.author_user_id,
        approvedByUserId: r.approved_by_user_id,
        visibilityScope: r.visibility_scope,
        status: r.status as QuestionStatus,
        subtopicAz: r.subtopic_az,
        learningObjectiveId: r.learning_objective_id,
        answerKeyPayload: (r.answer_key_payload ?? {}) as Record<string, unknown>,
        explanationAz: r.explanation_az,
        sourceDraftId: r.source_draft_id,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      };
    }),
    total,
    page: query.page,
    limit: query.limit,
  };
}

export async function updateApprovedQuestion(
  db: DbAdapter,
  teacherUserId: string,
  isAdmin: boolean,
  questionId: string,
  input: UpdateQuestionInput
): Promise<TeacherQuestionDto> {
  return db.withTransaction(async (tx) => {
    const res = await tx.query<{
      question_id: string;
      author_user_id: string;
      approved_by_user_id: string;
      visibility_scope: string;
      status: string;
      subject_slug: string;
      grade_level: number;
      topic_id: string;
      topic_title_az: string;
      subtopic_az: string | null;
      learning_objective_id: string | null;
      difficulty: number;
      question_type: string;
      public_payload: unknown;
      answer_key_payload: unknown;
      explanation_az: string | null;
      time_limit_sec: number;
      version: number;
      source_draft_id: string | null;
      created_at: string;
      updated_at: string;
    }>(
      `SELECT q.question_id, q.author_user_id, q.approved_by_user_id,
              q.visibility_scope, q.status,
              COALESCE(q.subject_slug, ct.subject_slug) AS subject_slug,
              COALESCE(q.grade_level, ct.grade_level) AS grade_level,
              q.topic_id, ct.title_az AS topic_title_az, q.subtopic_az,
              q.learning_objective_id, q.difficulty, q.question_type,
              q.public_payload, q.answer_key_payload, q.explanation_az,
              q.time_limit_sec, q.version, q.source_draft_id, q.created_at, q.updated_at
       FROM questions q
       JOIN curriculum_topics ct ON ct.topic_id = q.topic_id
       WHERE q.question_id = $1
       FOR UPDATE`,
      [questionId]
    );
    const existing = res.rows[0];
    if (!existing) throw new AppError('ERR_NOT_FOUND', 404, 'Sual tapılmadı.');
    if (!isAdmin && existing.author_user_id !== teacherUserId) {
      throw new AppError('ERR_FORBIDDEN', 403, 'Bu sualı redaktə etmək icazəniz yoxdur.');
    }

    const nextPublic = input.publicPayload ?? existing.public_payload;
    const nextAnswerKey = input.answerKeyPayload ?? existing.answer_key_payload;
    const nextExplanation =
      input.explanationAz !== undefined ? input.explanationAz : existing.explanation_az;
    const nextVersion = existing.version + 1;

    await tx.query(
      `INSERT INTO question_versions (
         question_id, version_number, public_payload, answer_key_payload,
         explanation_az, edited_by_user_id, change_summary
       )
       VALUES ($1, $2, $3::jsonb, $4::jsonb, $5, $6, $7)`,
      [
        questionId,
        nextVersion,
        JSON.stringify(nextPublic),
        JSON.stringify(nextAnswerKey),
        nextExplanation,
        teacherUserId,
        input.changeSummary ?? 'Müəllim tərəfindən redaktə edildi',
      ]
    );

    const upd = await tx.query<{ updated_at: string }>(
      `UPDATE questions
       SET public_payload = $1::jsonb,
           answer_key_payload = $2::jsonb,
           explanation_az = $3,
           difficulty = $4,
           time_limit_sec = $5,
           version = $6,
           updated_at = NOW()
       WHERE question_id = $7
       RETURNING updated_at`,
      [
        JSON.stringify(nextPublic),
        JSON.stringify(nextAnswerKey),
        nextExplanation,
        input.difficulty ?? existing.difficulty,
        input.timeLimitSec ?? existing.time_limit_sec,
        nextVersion,
        questionId,
      ]
    );

    await tx.query(
      `INSERT INTO question_reviews (question_id, reviewer_user_id, action, notes)
       VALUES ($1, $2, 'edited', $3)`,
      [questionId, teacherUserId, input.changeSummary ?? null]
    );

    const pub = parsePublicPayload(nextPublic);
    return {
      questionId: existing.question_id,
      subjectSlug: existing.subject_slug,
      gradeLevel: existing.grade_level,
      topicId: existing.topic_id,
      topicTitleAz: existing.topic_title_az,
      difficulty: input.difficulty ?? existing.difficulty,
      questionType: existing.question_type as QuestionType,
      promptAz: pub.promptAz,
      options: pub.options,
      unitAz: pub.unitAz,
      timeLimitSec: input.timeLimitSec ?? existing.time_limit_sec,
      version: nextVersion,
      authorUserId: existing.author_user_id,
      approvedByUserId: existing.approved_by_user_id,
      visibilityScope: existing.visibility_scope,
      status: existing.status as QuestionStatus,
      subtopicAz: existing.subtopic_az,
      learningObjectiveId: existing.learning_objective_id,
      answerKeyPayload: (nextAnswerKey ?? {}) as Record<string, unknown>,
      explanationAz: nextExplanation,
      sourceDraftId: existing.source_draft_id,
      createdAt: existing.created_at,
      updatedAt: upd.rows[0]?.updated_at ?? existing.updated_at,
    };
  });
}

export async function archiveQuestion(
  db: DbAdapter,
  teacherUserId: string,
  isAdmin: boolean,
  questionId: string
): Promise<void> {
  await db.withTransaction(async (tx) => {
    const res = await tx.query<{ author_user_id: string }>(
      `SELECT author_user_id FROM questions WHERE question_id = $1 FOR UPDATE`,
      [questionId]
    );
    const row = res.rows[0];
    if (!row) throw new AppError('ERR_NOT_FOUND', 404, 'Sual tapılmadı.');
    if (!isAdmin && row.author_user_id !== teacherUserId) {
      throw new AppError('ERR_FORBIDDEN', 403, 'Bu sualı arxivləmək icazəniz yoxdur.');
    }
    await tx.query(
      `UPDATE questions
       SET status = 'archived', is_active = FALSE, archived_at = NOW(), updated_at = NOW()
       WHERE question_id = $1`,
      [questionId]
    );
    await tx.query(
      `INSERT INTO question_reviews (question_id, reviewer_user_id, action, notes)
       VALUES ($1, $2, 'archived', 'Sual arxivləndi')`,
      [questionId, teacherUserId]
    );
  });
}

/**
 * STRICT STUDENT DELIVERY:
 * - Returns ONLY approved & active questions.
 * - NEVER selects answer_key_payload, explanation_az, author_user_id, or source_draft_id.
 */
export async function listStudentQuestions(
  db: DbAdapter,
  query: QuestionFilterQuery
): Promise<{ items: StudentPublicQuestionDto[]; total: number; page: number; limit: number }> {
  const params: unknown[] = [];
  const clauses: string[] = [`q.status = 'approved'`, `q.is_active = TRUE`];

  if (query.grade) {
    params.push(query.grade);
    clauses.push(`COALESCE(q.grade_level, ct.grade_level) = $${params.length}`);
  }
  if (query.subject) {
    params.push(query.subject);
    clauses.push(`COALESCE(q.subject_slug, ct.subject_slug) = $${params.length}`);
  }
  if (query.topicId) {
    params.push(query.topicId);
    clauses.push(`q.topic_id = $${params.length}`);
  }
  if (query.difficulty) {
    params.push(query.difficulty);
    clauses.push(`q.difficulty = $${params.length}`);
  }
  if (query.questionType) {
    params.push(query.questionType);
    clauses.push(`q.question_type = $${params.length}`);
  }

  const whereSql = `WHERE ${clauses.join(' AND ')}`;
  const countRes = await db.query<{ cnt: string }>(
    `SELECT COUNT(*)::text AS cnt
     FROM questions q
     JOIN curriculum_topics ct ON ct.topic_id = q.topic_id
     ${whereSql}`,
    params
  );
  const total = Number(countRes.rows[0]?.cnt ?? 0);

  const offset = (query.page - 1) * query.limit;
  params.push(query.limit, offset);

  const rowsRes = await db.query<{
    question_id: string;
    subject_slug: string;
    grade_level: number;
    topic_id: string;
    topic_title_az: string;
    difficulty: number;
    question_type: string;
    public_payload: unknown;
    time_limit_sec: number;
    version: number;
  }>(
    `SELECT q.question_id,
            COALESCE(q.subject_slug, ct.subject_slug) AS subject_slug,
            COALESCE(q.grade_level, ct.grade_level) AS grade_level,
            q.topic_id, ct.title_az AS topic_title_az,
            q.difficulty, q.question_type, q.public_payload,
            q.time_limit_sec, q.version
     FROM questions q
     JOIN curriculum_topics ct ON ct.topic_id = q.topic_id
     ${whereSql}
     ORDER BY q.created_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  return {
    items: rowsRes.rows.map((r) => {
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
        version: r.version,
      };
    }),
    total,
    page: query.page,
    limit: query.limit,
  };
}

export async function checkStudentAnswer(
  db: DbAdapter,
  questionId: string,
  input: CheckAnswerInput
): Promise<{ isCorrect: boolean; explanationAz: string | null }> {
  const res = await db.query<{
    question_type: string;
    answer_key_payload: unknown;
    explanation_az: string | null;
  }>(
    `SELECT question_type, answer_key_payload, explanation_az
     FROM questions
     WHERE question_id = $1 AND status = 'approved' AND is_active = TRUE`,
    [questionId]
  );

  const row = res.rows[0];
  if (!row) throw new AppError('ERR_NOT_FOUND', 404, 'Təsdiqlənmiş sual tapılmadı.');

  const key = (row.answer_key_payload ?? {}) as Record<string, unknown>;
  let isCorrect = false;

  if (row.question_type === 'mcq') {
    isCorrect =
      typeof input.submittedOptionId === 'string' &&
      input.submittedOptionId.trim() === String(key.correctOptionId ?? '');
  } else if (row.question_type === 'true_false') {
    if (typeof input.submittedBoolean === 'boolean' && typeof key.booleanValue === 'boolean') {
      isCorrect = input.submittedBoolean === key.booleanValue;
    } else if (typeof input.submittedOptionId === 'string') {
      isCorrect = input.submittedOptionId.trim() === String(key.correctOptionId ?? '');
    }
  } else if (row.question_type === 'numeric') {
    const expected = typeof key.numericValue === 'number' ? key.numericValue : NaN;
    const tol = typeof key.tolerance === 'number' ? key.tolerance : 0.001;
    if (typeof input.submittedNumeric === 'number' && Number.isFinite(expected)) {
      isCorrect = Math.abs(input.submittedNumeric - expected) <= tol;
    }
  } else if (row.question_type === 'short_answer') {
    const accepted = Array.isArray(key.acceptedAnswers)
      ? key.acceptedAnswers.map((a) => String(a))
      : [];
    const caseSensitive = Boolean(key.caseSensitive);
    const submitted = (input.submittedText ?? '').trim();
    isCorrect = accepted.some((ans) =>
      caseSensitive
        ? submitted === ans.trim()
        : submitted.toLocaleLowerCase('az') === ans.trim().toLocaleLowerCase('az')
    );
  }

  return { isCorrect, explanationAz: row.explanation_az };
}
