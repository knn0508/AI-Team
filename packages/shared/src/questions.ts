import { z } from 'zod';

export const QUESTION_TYPES = ['mcq', 'true_false', 'numeric', 'short_answer'] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const QUESTION_TYPE_LABELS_AZ: Record<QuestionType, string> = {
  mcq: 'Çoxseçimli test',
  true_false: 'Doğru / Yanlış',
  numeric: 'Rəqəmsal cavab',
  short_answer: 'Qısa cavab',
};

export const QUESTION_STATUSES = [
  'draft',
  'pending_review',
  'approved',
  'rejected',
  'archived',
] as const;
export type QuestionStatus = (typeof QUESTION_STATUSES)[number];

export const QUESTION_STATUS_LABELS_AZ: Record<QuestionStatus, string> = {
  draft: 'Qaralama',
  pending_review: 'Yoxlama gözləyir',
  approved: 'Təsdiqlənib',
  rejected: 'Rədd edilib',
  archived: 'Arxivlənib',
};

export const VALIDATION_STATUSES = ['valid', 'invalid', 'needs_manual_review'] as const;
export type ValidationStatus = (typeof VALIDATION_STATUSES)[number];

export const VALIDATION_STATUS_LABELS_AZ: Record<ValidationStatus, string> = {
  valid: 'Riyazi yoxlamadan keçdi',
  invalid: 'Xəta aşkarlandı',
  needs_manual_review: 'Müəllim yoxlaması lazımdır',
};

export const DIFFICULTY_LABELS_AZ: Record<number, string> = {
  1: 'Çox asan',
  2: 'Asan',
  3: 'Orta',
  4: 'Çətin',
  5: 'Olimpiada',
};

export const AI_QUESTION_MAX_BATCH = 15;

export const questionOptionSchema = z.object({
  id: z.string().trim().min(1).max(16),
  textAz: z.string().trim().min(1, 'Variant mətni boş ola bilməz.').max(240),
});

export const generateQuestionsSchema = z.object({
  gradeLevel: z.coerce
    .number()
    .int()
    .min(5, 'Sinif 5–11 olmalıdır.')
    .max(11, 'Sinif 5–11 olmalıdır.'),
  subjectSlug: z.string().trim().min(2).max(40),
  topicId: z.string().uuid('Düzgün mövzu seçin.'),
  subtopicAz: z.string().trim().max(120).optional(),
  learningObjectiveId: z.string().uuid().optional(),
  difficulty: z.coerce.number().int().min(1).max(5),
  count: z.coerce
    .number()
    .int()
    .min(1, 'Minimum 1 sual.')
    .max(AI_QUESTION_MAX_BATCH, `Maksimum ${AI_QUESTION_MAX_BATCH} sual.`),
  questionType: z.enum(QUESTION_TYPES),
  language: z.enum(['az', 'en', 'ru']).default('az'),
});

export const draftPayloadSchema = z.object({
  promptAz: z.string().trim().min(5, 'Sual mətni ən azı 5 simvol olmalıdır.').max(1000),
  options: z.array(questionOptionSchema).optional(),
  correctOptionId: z.string().trim().optional(),
  numericValue: z.number().finite().optional(),
  tolerance: z.number().min(0).max(1000).optional(),
  booleanValue: z.boolean().optional(),
  acceptedAnswers: z.array(z.string().trim().min(1).max(160)).optional(),
  caseSensitive: z.boolean().optional(),
  unitAz: z.string().trim().max(32).optional(),
  explanationAz: z.string().trim().max(1200).optional(),
  mathExpression: z.string().trim().max(240).optional(),
  estimatedTimeSec: z.number().int().min(10).max(300).optional(),
  learningObjectiveHint: z.string().trim().max(240).optional(),
});

export const updateDraftSchema = z.object({
  draftPayload: draftPayloadSchema.partial().optional(),
  difficulty: z.coerce.number().int().min(1).max(5).optional(),
  subtopicAz: z.string().trim().max(120).optional(),
});

export const rejectDraftSchema = z.object({
  reason: z.string().trim().min(3, 'Rədd etmə səbəbini qısa yazın.').max(500),
});

export const approveDraftSchema = z.object({
  visibilityScope: z
    .enum(['teacher_private', 'school_shared', 'global_verified'])
    .default('teacher_private'),
  notes: z.string().trim().max(500).optional(),
});

export const updateQuestionSchema = z.object({
  publicPayload: z
    .object({
      promptAz: z.string().trim().min(5).max(1000),
      options: z.array(questionOptionSchema).optional(),
      unitAz: z.string().trim().max(32).optional(),
    })
    .optional(),
  answerKeyPayload: z
    .object({
      correctOptionId: z.string().trim().optional(),
      numericValue: z.number().finite().optional(),
      tolerance: z.number().min(0).max(1000).optional(),
      booleanValue: z.boolean().optional(),
      acceptedAnswers: z.array(z.string().trim().min(1).max(160)).optional(),
      caseSensitive: z.boolean().optional(),
      mathExpression: z.string().trim().max(240).optional(),
    })
    .optional(),
  explanationAz: z.string().trim().max(1200).optional(),
  difficulty: z.coerce.number().int().min(1).max(5).optional(),
  timeLimitSec: z.coerce.number().int().min(10).max(300).optional(),
  changeSummary: z.string().trim().max(240).optional(),
});

export const questionFilterQuerySchema = z.object({
  grade: z.coerce.number().int().min(5).max(11).optional(),
  subject: z.string().trim().max(40).optional(),
  topicId: z.string().uuid().optional(),
  difficulty: z.coerce.number().int().min(1).max(5).optional(),
  status: z.enum(QUESTION_STATUSES).optional(),
  questionType: z.enum(QUESTION_TYPES).optional(),
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const checkAnswerSchema = z.object({
  submittedOptionId: z.string().trim().max(32).optional(),
  submittedNumeric: z.number().finite().optional(),
  submittedText: z.string().trim().max(240).optional(),
  submittedBoolean: z.boolean().optional(),
});

export interface QuestionOptionDto {
  id: string;
  textAz: string;
}

export interface StudentPublicQuestionDto {
  questionId: string;
  subjectSlug: string;
  gradeLevel: number;
  topicId: string;
  topicTitleAz: string;
  difficulty: number;
  questionType: QuestionType;
  promptAz: string;
  options?: QuestionOptionDto[];
  unitAz?: string;
  timeLimitSec: number;
  version: number;
}

export interface TeacherQuestionDto extends StudentPublicQuestionDto {
  authorUserId: string;
  approvedByUserId: string;
  visibilityScope: string;
  status: QuestionStatus;
  subtopicAz: string | null;
  learningObjectiveId: string | null;
  answerKeyPayload: Record<string, unknown>;
  explanationAz: string | null;
  sourceDraftId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface QuestionDraftDto {
  draftId: string;
  topicId: string;
  topicTitleAz: string;
  gradeLevel: number;
  subjectSlug: string;
  subtopicAz: string | null;
  difficulty: number;
  questionType: QuestionType;
  draftPayload: z.infer<typeof draftPayloadSchema>;
  mathVerifierPassed: boolean;
  mathVerifierNotes: string | null;
  validationStatus: ValidationStatus;
  llmProvider: string;
  promptVersion: string;
  reviewStatus: string;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface QuestionBankStatsDto {
  approvedCount: number;
  draftCount: number;
  pendingReviewCount: number;
  rejectedCount: number;
  archivedCount: number;
}

export interface QuestionFilterMetadataDto {
  subjects: { subjectSlug: string; nameAz: string }[];
  grades: number[];
  topics: {
    topicId: string;
    subjectSlug: string;
    gradeLevel: number;
    standardCode: string;
    titleAz: string;
    referenceStatus: string;
  }[];
  learningObjectives: {
    objectiveId: string;
    topicId: string;
    titleAz: string;
    sourceType: string;
  }[];
}

export type GenerateQuestionsInput = z.infer<typeof generateQuestionsSchema>;
export type DraftPayloadInput = z.infer<typeof draftPayloadSchema>;
export type UpdateDraftInput = z.infer<typeof updateDraftSchema>;
export type ApproveDraftInput = z.infer<typeof approveDraftSchema>;
export type UpdateQuestionInput = z.infer<typeof updateQuestionSchema>;
export type QuestionFilterQuery = z.infer<typeof questionFilterQuerySchema>;
export type CheckAnswerInput = z.infer<typeof checkAnswerSchema>;
