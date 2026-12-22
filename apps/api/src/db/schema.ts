import {
  type AnyPgColumn,
  bigint,
  boolean,
  date,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';

// 1. Schools, Adult Users & Sessions
export const schools = pgTable('schools', {
  schoolId: uuid('school_id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  regionCode: text('region_code').notNull(),
  planTier: text('plan_tier').notNull().default('pilot'),
  externalLmsRef: text('external_lms_ref').unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const users = pgTable('users', {
  userId: uuid('user_id').primaryKey().defaultRandom(),
  role: text('role').notNull(),
  phoneE164: text('phone_e164').unique(),
  email: text('email').unique(),
  passwordHash: text('password_hash'),
  fullName: text('full_name').notNull(),
  preferredLocale: text('preferred_locale').notNull().default('az'),
  termsAcceptedAt: timestamp('terms_accepted_at', { withTimezone: true }),
  isActive: boolean('is_active').notNull().default(true),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const authSessions = pgTable('auth_sessions', {
  sessionId: uuid('session_id').primaryKey().defaultRandom(),
  principalType: text('principal_type').notNull(),
  principalId: uuid('principal_id').notNull(),
  role: text('role').notNull(),
  refreshTokenHash: text('refresh_token_hash').notNull().unique(),
  deviceMode: text('device_mode').notNull().default('personal'),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const curriculumSubjects = pgTable('curriculum_subjects', {
  subjectSlug: text('subject_slug').primaryKey(),
  nameAz: text('name_az').notNull(),
});

export const teacherProfiles = pgTable('teacher_profiles', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.userId, { onDelete: 'cascade' }),
  schoolId: uuid('school_id').references(() => schools.schoolId, { onDelete: 'set null' }),
  primarySubject: text('primary_subject')
    .notNull()
    .default('mathematics')
    .references(() => curriculumSubjects.subjectSlug),
  verifiedTeacher: boolean('verified_teacher').notNull().default(false),
  aiDailyQuota: integer('ai_daily_quota').notNull().default(50),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const parentProfiles = pgTable('parent_profiles', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.userId, { onDelete: 'cascade' }),
  monthlyReportOptIn: boolean('monthly_report_opt_in').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const studentProfiles = pgTable('student_profiles', {
  studentId: uuid('student_id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .unique()
    .references(() => users.userId, { onDelete: 'cascade' }),
  studentTag: text('student_tag').notNull().unique(),
  pinHash: text('pin_hash'),
  activationStatus: text('activation_status').notNull().default('active'),
  failedPinAttempts: smallint('failed_pin_attempts').notNull().default(0),
  pinLockedUntil: timestamp('pin_locked_until', { withTimezone: true }),
  displayName: text('display_name').notNull(),
  gradeLevel: smallint('grade_level').notNull(),
  avatarKey: text('avatar_key').notNull().default('qartal_gold'),
  originType: text('origin_type').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// 2. ParentChild Relationships & Invite / 6-Digit Activation Codes
export const parentStudentLinks = pgTable(
  'parent_student_links',
  {
    parentUserId: uuid('parent_user_id')
      .notNull()
      .references(() => parentProfiles.userId, { onDelete: 'cascade' }),
    studentId: uuid('student_id')
      .notNull()
      .references(() => studentProfiles.studentId, { onDelete: 'cascade' }),
    relationship: text('relationship').notNull().default('guardian'),
    consentGrantedAt: timestamp('consent_granted_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.parentUserId, t.studentId] })]
);

export const studentInviteCodes = pgTable('student_invite_codes', {
  inviteId: uuid('invite_id').primaryKey().defaultRandom(),
  codeHash: text('code_hash').notNull().unique(),
  purpose: text('purpose').notNull(),
  issuerUserId: uuid('issuer_user_id')
    .notNull()
    .references(() => users.userId, { onDelete: 'cascade' }),
  targetStudentId: uuid('target_student_id').references(() => studentProfiles.studentId, {
    onDelete: 'cascade',
  }),
  intendedGrade: smallint('intended_grade'),
  labelHint: text('label_hint'),
  status: text('status').notNull().default('active'),
  failedAttempts: smallint('failed_attempts').notNull().default(0),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  consumedAt: timestamp('consumed_at', { withTimezone: true }),
  consumedByStudentId: uuid('consumed_by_student_id').references(() => studentProfiles.studentId, {
    onDelete: 'set null',
  }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// 3. TeacherClasses & ClassStudents
export const classes = pgTable('classes', {
  classId: uuid('class_id').primaryKey().defaultRandom(),
  teacherUserId: uuid('teacher_user_id')
    .notNull()
    .references(() => teacherProfiles.userId, { onDelete: 'restrict' }),
  schoolId: uuid('school_id').references(() => schools.schoolId, { onDelete: 'set null' }),
  name: text('name').notNull(),
  gradeLevel: smallint('grade_level').notNull(),
  subjectSlug: text('subject_slug')
    .notNull()
    .default('mathematics')
    .references(() => curriculumSubjects.subjectSlug),
  permanentClassCode: text('permanent_class_code').notNull().unique(),
  inviteCodeHash: text('invite_code_hash').unique(),
  isJoinLocked: boolean('is_join_locked').notNull().default(false),
  archivedAt: timestamp('archived_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const classEnrollments = pgTable(
  'class_enrollments',
  {
    classId: uuid('class_id')
      .notNull()
      .references(() => classes.classId, { onDelete: 'cascade' }),
    studentId: uuid('student_id')
      .notNull()
      .references(() => studentProfiles.studentId, { onDelete: 'cascade' }),
    status: text('status').notNull().default('active'),
    joinedVia: text('joined_via').notNull(),
    joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.classId, t.studentId] })]
);

// 4. Curriculum, Quarantined AI Drafts & Approved Question Bank
export const curriculumTopics = pgTable('curriculum_topics', {
  topicId: uuid('topic_id').primaryKey().defaultRandom(),
  subjectSlug: text('subject_slug')
    .notNull()
    .references(() => curriculumSubjects.subjectSlug),
  gradeLevel: smallint('grade_level').notNull(),
  parentTopicId: uuid('parent_topic_id').references((): AnyPgColumn => curriculumTopics.topicId, {
    onDelete: 'cascade',
  }),
  standardCode: text('standard_code').notNull().unique(),
  titleAz: text('title_az').notNull(),
  descriptionAz: text('description_az'),
  subtopicAz: text('subtopic_az'),
  referenceStatus: text('reference_status').notNull().default('initial_taxonomy'),
  sortOrder: smallint('sort_order').notNull().default(0),
  prerequisiteTopicIds: uuid('prerequisite_topic_ids').array().notNull().default([]),
});

export const learningObjectives = pgTable(
  'learning_objectives',
  {
    objectiveId: uuid('objective_id').primaryKey().defaultRandom(),
    topicId: uuid('topic_id')
      .notNull()
      .references(() => curriculumTopics.topicId, { onDelete: 'cascade' }),
    titleAz: text('title_az').notNull(),
    sourceType: text('source_type').notNull().default('initial_taxonomy'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique().on(t.topicId, t.titleAz)]
);

export const aiQuestionDrafts = pgTable('ai_question_drafts', {
  draftId: uuid('draft_id').primaryKey().defaultRandom(),
  requestedByUserId: uuid('requested_by_user_id')
    .notNull()
    .references(() => teacherProfiles.userId, { onDelete: 'cascade' }),
  topicId: uuid('topic_id')
    .notNull()
    .references(() => curriculumTopics.topicId),
  gradeLevel: smallint('grade_level'),
  subjectSlug: text('subject_slug').references(() => curriculumSubjects.subjectSlug),
  subtopicAz: text('subtopic_az'),
  learningObjectiveId: uuid('learning_objective_id').references(
    () => learningObjectives.objectiveId,
    { onDelete: 'set null' }
  ),
  difficulty: smallint('difficulty').notNull(),
  questionType: text('question_type').notNull(),
  draftPayload: jsonb('draft_payload').notNull(),
  mathVerifierPassed: boolean('math_verifier_passed').notNull().default(false),
  mathVerifierNotes: text('math_verifier_notes'),
  validationStatus: text('validation_status').notNull().default('needs_manual_review'),
  llmProvider: text('llm_provider').notNull(),
  promptVersion: text('prompt_version').notNull(),
  generationMeta: jsonb('generation_meta').notNull().default({}),
  reviewStatus: text('review_status').notNull().default('pending_review'),
  reviewedByUserId: uuid('reviewed_by_user_id').references(() => users.userId),
  reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
  rejectionReason: text('rejection_reason'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const questions = pgTable('questions', {
  questionId: uuid('question_id').primaryKey().defaultRandom(),
  sourceDraftId: uuid('source_draft_id')
    .unique()
    .references(() => aiQuestionDrafts.draftId, { onDelete: 'set null' }),
  authorUserId: uuid('author_user_id')
    .notNull()
    .references(() => users.userId),
  approvedByUserId: uuid('approved_by_user_id')
    .notNull()
    .references(() => users.userId),
  visibilityScope: text('visibility_scope').notNull().default('teacher_private'),
  status: text('status').notNull().default('approved'),
  schoolId: uuid('school_id').references(() => schools.schoolId, { onDelete: 'set null' }),
  subjectSlug: text('subject_slug').references(() => curriculumSubjects.subjectSlug),
  gradeLevel: smallint('grade_level'),
  topicId: uuid('topic_id')
    .notNull()
    .references(() => curriculumTopics.topicId),
  subtopicAz: text('subtopic_az'),
  learningObjectiveId: uuid('learning_objective_id').references(
    () => learningObjectives.objectiveId,
    { onDelete: 'set null' }
  ),
  difficulty: smallint('difficulty').notNull(),
  questionType: text('question_type').notNull(),
  publicPayload: jsonb('public_payload').notNull(),
  answerKeyPayload: jsonb('answer_key_payload').notNull(),
  explanationAz: text('explanation_az'),
  timeLimitSec: smallint('time_limit_sec').notNull().default(45),
  isActive: boolean('is_active').notNull().default(true),
  version: integer('version').notNull().default(1),
  archivedAt: timestamp('archived_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const questionVersions = pgTable(
  'question_versions',
  {
    versionId: uuid('version_id').primaryKey().defaultRandom(),
    questionId: uuid('question_id')
      .notNull()
      .references(() => questions.questionId, { onDelete: 'cascade' }),
    versionNumber: integer('version_number').notNull(),
    publicPayload: jsonb('public_payload').notNull(),
    answerKeyPayload: jsonb('answer_key_payload').notNull(),
    explanationAz: text('explanation_az'),
    editedByUserId: uuid('edited_by_user_id')
      .notNull()
      .references(() => users.userId),
    changeSummary: text('change_summary'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique().on(t.questionId, t.versionNumber)]
);

export const questionReviews = pgTable('question_reviews', {
  reviewId: uuid('review_id').primaryKey().defaultRandom(),
  draftId: uuid('draft_id').references(() => aiQuestionDrafts.draftId, { onDelete: 'set null' }),
  questionId: uuid('question_id').references(() => questions.questionId, { onDelete: 'set null' }),
  reviewerUserId: uuid('reviewer_user_id')
    .notNull()
    .references(() => users.userId),
  action: text('action').notNull(),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const questionSets = pgTable('question_sets', {
  questionSetId: uuid('question_set_id').primaryKey().defaultRandom(),
  ownerUserId: uuid('owner_user_id')
    .notNull()
    .references(() => users.userId),
  classId: uuid('class_id').references(() => classes.classId, { onDelete: 'set null' }),
  title: text('title').notNull(),
  gradeLevel: smallint('grade_level').notNull(),
  isArchived: boolean('is_archived').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const questionSetItems = pgTable(
  'question_set_items',
  {
    questionSetId: uuid('question_set_id')
      .notNull()
      .references(() => questionSets.questionSetId, { onDelete: 'cascade' }),
    questionId: uuid('question_id')
      .notNull()
      .references(() => questions.questionId, { onDelete: 'restrict' }),
    position: smallint('position').notNull(),
  },
  (t) => [primaryKey({ columns: [t.questionSetId, t.questionId] })]
);

// 5. Rooms (Game Sessions) & Participants
export const gameSessions = pgTable('game_sessions', {
  sessionId: uuid('session_id').primaryKey().defaultRandom(),
  title: text('title').notNull().default('Riyaziyyat Oyun Sessiyası'),
  mode: text('mode').notNull(),
  gameSkin: text('game_skin').notNull().default('tower_defense'),
  hostTeacherId: uuid('host_teacher_id').references(() => teacherProfiles.userId),
  studentId: uuid('student_id').references(() => studentProfiles.studentId, {
    onDelete: 'cascade',
  }),
  classId: uuid('class_id').references(() => classes.classId, { onDelete: 'set null' }),
  questionSetId: uuid('question_set_id').references(() => questionSets.questionSetId),
  roomPin: text('room_pin'),
  status: text('status').notNull().default('WAITING'),
  config: jsonb('config').notNull().default({}),
  gameState: jsonb('game_state').notNull().default({}),
  startedAt: timestamp('started_at', { withTimezone: true }),
  pausedAt: timestamp('paused_at', { withTimezone: true }),
  finishedAt: timestamp('finished_at', { withTimezone: true }),
  endedAt: timestamp('ended_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const gameSessionQuestions = pgTable(
  'game_session_questions',
  {
    sessionId: uuid('session_id')
      .notNull()
      .references(() => gameSessions.sessionId, { onDelete: 'cascade' }),
    questionId: uuid('question_id')
      .notNull()
      .references(() => questions.questionId, { onDelete: 'restrict' }),
    position: smallint('position').notNull(),
    questionVersion: integer('question_version').notNull().default(1),
    timeLimitSec: smallint('time_limit_sec').notNull().default(45),
    answeredAt: timestamp('answered_at', { withTimezone: true }),
    isCorrect: boolean('is_correct'),
    scoreAwarded: integer('score_awarded').notNull().default(0),
    responseTimeMs: integer('response_time_ms'),
  },
  (t) => [primaryKey({ columns: [t.sessionId, t.questionId] })]
);

export const gameResults = pgTable('game_results', {
  resultId: uuid('result_id').primaryKey().defaultRandom(),
  sessionId: uuid('session_id')
    .notNull()
    .unique()
    .references(() => gameSessions.sessionId, { onDelete: 'cascade' }),
  studentId: uuid('student_id')
    .notNull()
    .references(() => studentProfiles.studentId, { onDelete: 'cascade' }),
  gameType: text('game_type').notNull(),
  totalQuestions: integer('total_questions').notNull(),
  correctAnswers: integer('correct_answers').notNull(),
  accuracyPercent: numeric('accuracy_percent', { precision: 5, scale: 2 })
    .notNull()
    .default('0.00'),
  finalScore: integer('final_score').notNull().default(0),
  xpEarned: integer('xp_earned').notNull().default(0),
  coinsEarned: integer('coins_earned').notNull().default(0),
  totalTimeMs: integer('total_time_ms').notNull().default(0),
  maxStreak: integer('max_streak').notNull().default(0),
  outcome: text('outcome').notNull(),
  metadata: jsonb('metadata').notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const studentMistakes = pgTable(
  'student_mistakes',
  {
    mistakeId: uuid('mistake_id').primaryKey().defaultRandom(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => studentProfiles.studentId, { onDelete: 'cascade' }),
    questionId: uuid('question_id')
      .notNull()
      .references(() => questions.questionId, { onDelete: 'restrict' }),
    questionVersion: integer('question_version').notNull().default(1),
    topicId: uuid('topic_id')
      .notNull()
      .references(() => curriculumTopics.topicId),
    lastAttemptId: uuid('last_attempt_id').references(() => questionAttempts.attemptId, {
      onDelete: 'set null',
    }),
    lastIncorrectAnswer: jsonb('last_incorrect_answer'),
    mistakeCount: integer('mistake_count').notNull().default(1),
    successfulRetries: integer('successful_retries').notNull().default(0),
    reviewStatus: text('review_status').notNull().default('new'),
    lastPracticedAt: timestamp('last_practiced_at', { withTimezone: true }),
    nextReviewAt: timestamp('next_review_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique().on(t.studentId, t.questionId)]
);

export const studentWalletTransactions = pgTable('student_wallet_transactions', {
  txId: uuid('tx_id').primaryKey().defaultRandom(),
  studentId: uuid('student_id')
    .notNull()
    .references(() => studentProfiles.studentId, { onDelete: 'cascade' }),
  sessionId: uuid('session_id').references(() => gameSessions.sessionId, { onDelete: 'set null' }),
  xpDelta: integer('xp_delta').notNull().default(0),
  coinsDelta: integer('coins_delta').notNull().default(0),
  reason: text('reason').notNull(),
  idempotencyKey: text('idempotency_key').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const gameParticipants = pgTable(
  'game_participants',
  {
    sessionId: uuid('session_id')
      .notNull()
      .references(() => gameSessions.sessionId, { onDelete: 'cascade' }),
    studentId: uuid('student_id')
      .notNull()
      .references(() => studentProfiles.studentId, { onDelete: 'cascade' }),
    gameScore: integer('game_score').notNull().default(0),
    xpAwarded: integer('xp_awarded').notNull().default(0),
    maxStreak: smallint('max_streak').notNull().default(0),
    bossQuestionsCleared: smallint('boss_questions_cleared').notNull().default(0),
    joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
  },
  (t) => [primaryKey({ columns: [t.sessionId, t.studentId] })]
);

// 6. Attempts, TopicMastery & Spaced Repetition Queue
export const questionAttempts = pgTable('question_attempts', {
  attemptId: uuid('attempt_id').primaryKey().defaultRandom(),
  clientAttemptId: uuid('client_attempt_id').unique(),
  studentId: uuid('student_id')
    .notNull()
    .references(() => studentProfiles.studentId, { onDelete: 'cascade' }),
  questionId: uuid('question_id')
    .notNull()
    .references(() => questions.questionId, { onDelete: 'restrict' }),
  topicId: uuid('topic_id')
    .notNull()
    .references(() => curriculumTopics.topicId),
  sessionId: uuid('session_id').references(() => gameSessions.sessionId, { onDelete: 'set null' }),
  isBossRetry: boolean('is_boss_retry').notNull().default(false),
  submittedAnswer: jsonb('submitted_answer').notNull(),
  isCorrect: boolean('is_correct').notNull(),
  hintUsed: boolean('hint_used').notNull().default(false),
  responseTimeMs: integer('response_time_ms').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const studentTopicMastery = pgTable(
  'student_topic_mastery',
  {
    studentId: uuid('student_id')
      .notNull()
      .references(() => studentProfiles.studentId, { onDelete: 'cascade' }),
    topicId: uuid('topic_id')
      .notNull()
      .references(() => curriculumTopics.topicId, { onDelete: 'cascade' }),
    attemptsCount: integer('attempts_count').notNull().default(0),
    correctCount: integer('correct_count').notNull().default(0),
    masteryScore: numeric('mastery_score', { precision: 5, scale: 4 }).notNull().default('0.0000'),
    masteryBand: text('mastery_band').notNull().default('insufficient_data'),
    currentStreak: smallint('current_streak').notNull().default(0),
    lastPracticedAt: timestamp('last_practiced_at', { withTimezone: true }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.studentId, t.topicId] })]
);

export const spacedRepetitionQueue = pgTable(
  'spaced_repetition_queue',
  {
    studentId: uuid('student_id')
      .notNull()
      .references(() => studentProfiles.studentId, { onDelete: 'cascade' }),
    questionId: uuid('question_id')
      .notNull()
      .references(() => questions.questionId, { onDelete: 'cascade' }),
    topicId: uuid('topic_id')
      .notNull()
      .references(() => curriculumTopics.topicId),
    boxLevel: smallint('box_level').notNull().default(1),
    consecutiveCorrect: smallint('consecutive_correct').notNull().default(0),
    dueAt: timestamp('due_at', { withTimezone: true }).notNull(),
    lastMissedAt: timestamp('last_missed_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.studentId, t.questionId] })]
);

// 7. Wallets & Missions
export const studentWallets = pgTable('student_wallets', {
  studentId: uuid('student_id')
    .primaryKey()
    .references(() => studentProfiles.studentId, { onDelete: 'cascade' }),
  totalXp: bigint('total_xp', { mode: 'number' }).notNull().default(0),
  coinsBalance: integer('coins_balance').notNull().default(0),
  currentLevel: smallint('current_level').notNull().default(1),
  dailyStreak: smallint('daily_streak').notNull().default(0),
  lastActiveDate: date('last_active_date'),
  unlockedBadges: text('unlocked_badges').array().notNull().default([]),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const missions = pgTable('missions', {
  missionId: uuid('mission_id').primaryKey().defaultRandom(),
  code: text('code').notNull().unique(),
  titleAz: text('title_az').notNull(),
  descriptionAz: text('description_az').notNull(),
  cadence: text('cadence').notNull(),
  targetCount: smallint('target_count').notNull(),
  xpReward: integer('xp_reward').notNull().default(25),
  coinsReward: integer('coins_reward').notNull().default(10),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const studentMissions = pgTable(
  'student_missions',
  {
    studentMissionId: uuid('student_mission_id').primaryKey().defaultRandom(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => studentProfiles.studentId, { onDelete: 'cascade' }),
    missionId: uuid('mission_id')
      .notNull()
      .references(() => missions.missionId, { onDelete: 'cascade' }),
    periodKey: text('period_key').notNull(),
    progressCount: smallint('progress_count').notNull().default(0),
    status: text('status').notNull().default('in_progress'),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique().on(t.studentId, t.missionId, t.periodKey)]
);
