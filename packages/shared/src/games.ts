import { z } from 'zod';
import type { StudentPublicQuestionDto } from './questions.js';

export const SINGLE_PLAYER_GAME_TYPES = [
  'speed_race',
  'mistake_bank',
  'boss_battle',
  'tower_defense',
] as const;
export type SinglePlayerGameType = (typeof SINGLE_PLAYER_GAME_TYPES)[number];

export const GAME_SESSION_STATES = [
  'created',
  'in_progress',
  'paused',
  'completed',
  'abandoned',
  'expired',
] as const;
export type GameSessionState = (typeof GAME_SESSION_STATES)[number];

export const MISTAKE_REVIEW_STATUSES = ['new', 'learning', 'reviewing', 'mastered'] as const;
export type MistakeReviewStatus = (typeof MISTAKE_REVIEW_STATUSES)[number];

export const MISTAKE_STATUS_LABELS_AZ: Record<MistakeReviewStatus, string> = {
  new: 'Yeni',
  learning: 'Öyrənilir',
  reviewing: 'Təkrarlanır',
  mastered: 'Mənimsənilib',
};

/**
 * Centralized server-authoritative scoring, reward & spaced-review configuration.
 * Never trust client-supplied score, XP, coins, or correctness.
 */
export const GAME_SCORING_CONFIG = {
  baseCorrectPoints: 100,
  maxSpeedBonusPoints: 50,
  incorrectPoints: 0,
  completionParticipationXp: 10,
  perCorrectXp: 5,
  coinsPerCorrect: 2,
  victoryBonusCoins: 10,
  bossMaxHp: 100,
  bossDamageBase: 20,
  bossStreakBonusDamage: 5,
  towerDefenseCastleMaxHp: 100,
  towerDefenseWaveLeakDamage: 20,
  // Configurable spaced review intervals (hours) — NOT claimed as scientifically validated
  mistakeReviewIntervalsHours: {
    firstRetrySuccess: 24,
    secondRetrySuccess: 72,
    thirdRetrySuccess: 168,
  },
} as const;

export interface GameCatalogItemDto {
  gameType: SinglePlayerGameType;
  titleAz: string;
  subtitleAz: string;
  descriptionAz: string;
  purposeAz: string;
  estimatedMinutes: string;
  defaultQuestionCount: number;
  defaultTimeLimitSec: number;
  accentColor: string;
}

export const GAME_CATALOG: GameCatalogItemDto[] = [
  {
    gameType: 'speed_race',
    titleAz: 'Sürət yarışı',
    subtitleAz: 'Suallara düzgün və sürətli cavab ver, finişə çat!',
    descriptionAz:
      'Virtual hədəfə qarşı fərdi yarış. Hər düzgün cavab səni finiş xəttinə yaxınlaşdırır.',
    purposeAz: 'Sürətli hesablama və zaman idarəetməsi',
    estimatedMinutes: '3–5 dəq',
    defaultQuestionCount: 8,
    defaultTimeLimitSec: 25,
    accentColor: '#2845BA',
  },
  {
    gameType: 'mistake_bank',
    titleAz: 'Səhvlər bankı',
    subtitleAz: 'Bu mövzuda bir az daha məşq edə bilərik.',
    descriptionAz: 'Əvvəl səhv etdiyin sualları intervallı təkrarla möhkəmləndir və tam mənimsə.',
    purposeAz: 'Məqsədli təkrar və zəif nöqtələrin gücləndirilməsi',
    estimatedMinutes: '3–6 dəq',
    defaultQuestionCount: 6,
    defaultTimeLimitSec: 45,
    accentColor: '#B26A00',
  },
  {
    gameType: 'boss_battle',
    titleAz: 'Boss döyüşü',
    subtitleAz: 'Ardıcıl düzgün cavablarla Boss-u məğlub et!',
    descriptionAz:
      'Səhvlər bankı və çətin mövzulara əsaslanan xüsusi sınaq. Cəzalandırıcı deyil, öyrədicidir.',
    purposeAz: 'Seriya qurma və çətin suallarla mübarizə',
    estimatedMinutes: '4–6 dəq',
    defaultQuestionCount: 6,
    defaultTimeLimitSec: 40,
    accentColor: '#7C3AED',
  },
  {
    gameType: 'tower_defense',
    titleAz: 'Qala müdafiəsi',
    subtitleAz: 'Sualları həll et, qüllələri gücləndir, qalanı qoru!',
    descriptionAz:
      'Hər dalğada riyaziyyat sualına düzgün cavab verərək müdafiə qülləsi tik və ya yüksəlt.',
    purposeAz: 'Strateji düşüncə və dəqiqlik',
    estimatedMinutes: '5–8 dəq',
    defaultQuestionCount: 6,
    defaultTimeLimitSec: 40,
    accentColor: '#12805C',
  },
];

export const startGameSessionSchema = z.object({
  gradeLevel: z.coerce.number().int().min(5).max(11).optional(),
  subjectSlug: z.string().trim().max(40).optional(),
  topicId: z.string().uuid().optional(),
  difficulty: z.coerce.number().int().min(1).max(5).optional(),
  questionCount: z.coerce.number().int().min(1).max(15).optional(),
  timeLimitSec: z.coerce.number().int().min(10).max(120).optional(),
});

export const submitGameAnswerSchema = z.object({
  questionId: z.string().uuid(),
  submittedOptionId: z.string().trim().max(32).optional(),
  submittedNumeric: z.number().finite().optional(),
  submittedText: z.string().trim().max(240).optional(),
  submittedBoolean: z.boolean().optional(),
  elapsedMs: z.coerce.number().int().min(0).max(600_000).optional(),
});

export interface SinglePlayerGameState {
  currentScore: number;
  correctCount: number;
  answeredCount: number;
  currentStreak: number;
  maxStreak: number;
  totalTimeMs: number;
  // Speed Race
  playerPosition?: number;
  // Boss Battle
  bossNameAz?: string;
  bossHp?: number;
  bossMaxHp?: number;
  // Tower Defense
  castleHp?: number;
  castleMaxHp?: number;
  currentWave?: number;
  totalWaves?: number;
  towersBuilt?: number;
  towerLevel?: number;
  waveResults?: { wave: number; defended: boolean }[];
}

export interface GameSessionQuestionItemDto extends StudentPublicQuestionDto {
  position: number;
  answered: boolean;
  isCorrect: boolean | null;
  scoreAwarded: number;
}

export interface GameSessionDto {
  sessionId: string;
  gameType: SinglePlayerGameType;
  status: GameSessionState;
  questions: GameSessionQuestionItemDto[];
  gameState: SinglePlayerGameState;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
}

export interface GameAnswerFeedbackDto {
  questionId: string;
  alreadyAnswered: boolean;
  isCorrect: boolean;
  scoreAwarded: number;
  speedBonus: number;
  explanationAz: string | null;
  feedbackMessageAz: string;
  gameState: SinglePlayerGameState;
  sessionCompleted: boolean;
  result?: GameResultDto;
}

export interface GameResultDto {
  resultId: string;
  sessionId: string;
  gameType: SinglePlayerGameType;
  totalQuestions: number;
  correctAnswers: number;
  accuracyPercent: number;
  finalScore: number;
  xpEarned: number;
  coinsEarned: number;
  totalTimeMs: number;
  maxStreak: number;
  outcome: 'victory' | 'completed' | 'defeat';
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface MistakeBankItemDto {
  mistakeId: string;
  questionId: string;
  topicId: string;
  topicTitleAz: string;
  promptAz: string;
  questionType: string;
  mistakeCount: number;
  successfulRetries: number;
  reviewStatus: MistakeReviewStatus;
  lastPracticedAt: string | null;
  nextReviewAt: string;
  isDue: boolean;
}

export interface MistakeBankOverviewDto {
  totalMistakes: number;
  dueCount: number;
  masteredCount: number;
  weakTopics: { topicId: string; topicTitleAz: string; mistakeCount: number }[];
  items: MistakeBankItemDto[];
}

export interface StudentDashboardSummaryDto {
  wallet: {
    totalXp: number;
    coinsBalance: number;
    currentLevel: number;
    dailyStreak: number;
  };
  mistakesDueCount: number;
  activeSession: {
    sessionId: string;
    gameType: SinglePlayerGameType;
    answeredCount: number;
    totalQuestions: number;
  } | null;
  recentResults: GameResultDto[];
  bestScore: number;
}

export type StartGameSessionInput = z.infer<typeof startGameSessionSchema>;
export type SubmitGameAnswerInput = z.infer<typeof submitGameAnswerSchema>;
