export const USER_ROLES = ['student', 'parent', 'teacher', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ADULT_ROLES = ['parent', 'teacher'] as const;
export type AdultSignupRole = (typeof ADULT_ROLES)[number];

export const MASTERY_BANDS = [
  'insufficient_data',
  'needs_support',
  'developing',
  'proficient',
  'mastered',
] as const;
export type MasteryBand = (typeof MASTERY_BANDS)[number];

export const ROLE_LABELS_AZ: Record<UserRole, string> = {
  student: 'Şagird',
  parent: 'Valideyn',
  teacher: 'Müəllim',
  admin: 'Administrator',
};

export const ROLE_DEFAULT_ROUTES: Record<UserRole, string> = {
  student: '/student',
  parent: '/parent',
  teacher: '/teacher',
  admin: '/teacher',
};

export const MASTERY_BAND_LABELS_AZ: Record<MasteryBand, string> = {
  insufficient_data: 'Məlumat azdır (<5 cəhd)',
  needs_support: 'Dəstək lazımdır',
  developing: 'İnkişaf edir',
  proficient: 'Yaxşı mənimsəyib',
  mastered: 'Tam mənimsəyib',
};

/**
 * Authenticated user profile returned by /auth/me, /auth/login, and registration endpoints.
 * Deliberately contains NO accessToken or refreshToken — browser auth uses HttpOnly cookies only.
 */
export interface AuthUser {
  subjectId: string;
  userId: string;
  role: UserRole;
  email: string;
  displayName: string;
  gradeLevel?: number;
  studentTag?: string;
  studentId?: string;
}

/**
 * Kept as alias for existing UI components during Phase 2 transition.
 */
export type AuthenticatedSession = AuthUser;

export type InvitationKind = 'parent' | 'teacher_class';
export type InvitationValidationStatus = 'valid' | 'invalid' | 'expired' | 'consumed' | 'revoked';

export interface InvitationValidationResult {
  valid: boolean;
  status: InvitationValidationStatus;
  kind?: InvitationKind;
  gradeLevel?: number;
  messageAz: string;
}

export interface ParentInvitationSummary {
  inviteId: string;
  intendedGrade: number;
  labelHint: string | null;
  status: 'active' | 'consumed' | 'revoked' | 'expired';
  expiresAt: string;
  consumedAt: string | null;
  createdAt: string;
}

export interface CreatedParentInvitation extends ParentInvitationSummary {
  /** Returned ONCE upon creation. Only the cryptographic hash is persisted in PostgreSQL. */
  rawCode: string;
}

export interface TeacherClassSummary {
  classId: string;
  name: string;
  gradeLevel: number;
  subjectSlug: string;
  permanentClassCode: string;
  isJoinLocked: boolean;
  studentCount: number;
  createdAt: string;
}

export interface ParentChildSummary {
  studentId: string;
  displayName: string;
  gradeLevel: number;
  studentTag: string;
  originType: string;
  createdAt: string;
}

export interface StudentSelfProfile {
  studentId: string;
  displayName: string;
  gradeLevel: number;
  studentTag: string;
  avatarKey: string;
  originType: string;
  classes: {
    classId: string;
    name: string;
    gradeLevel: number;
    subjectSlug: string;
  }[];
}

// -----------------------------------------------------------------------------
// Phase 3: Teacher Classroom & Room Lifecycle Contracts
// -----------------------------------------------------------------------------
export const ROOM_STATUSES = ['WAITING', 'STARTING', 'ACTIVE', 'PAUSED', 'FINISHED'] as const;
export type RoomStatus = (typeof ROOM_STATUSES)[number];

export const ROOM_GAME_MODES = ['tower_defense', 'speed_race', 'bazaar', 'team_campaign'] as const;
export type RoomGameMode = (typeof ROOM_GAME_MODES)[number];

export const ROOM_STATUS_LABELS_AZ: Record<RoomStatus, string> = {
  WAITING: 'Gözləyir',
  STARTING: 'Başlayır',
  ACTIVE: 'Aktivdir',
  PAUSED: 'Fasilədədir',
  FINISHED: 'Bitib',
};

export const ROOM_GAME_MODE_LABELS_AZ: Record<RoomGameMode, string> = {
  tower_defense: 'Qala müdafiəsi',
  speed_race: 'Sürət yarışı',
  bazaar: 'Şərq bazarı',
  team_campaign: 'Komanda yürüşü',
};

export const VALID_ROOM_TRANSITIONS: Record<RoomStatus, readonly RoomStatus[]> = {
  WAITING: ['STARTING', 'FINISHED'],
  STARTING: ['ACTIVE', 'PAUSED', 'FINISHED'],
  ACTIVE: ['PAUSED', 'FINISHED'],
  PAUSED: ['ACTIVE', 'FINISHED'],
  FINISHED: [],
};

export interface CurriculumTopicDto {
  topicId: string;
  gradeLevel: number;
  standardCode: string;
  titleAz: string;
  sortOrder: number;
}

/**
 * Privacy-safe student view exposed to teachers.
 * NEVER contains real email, phone, password_hash, or user_id.
 */
export interface EnrolledStudentProfileDto {
  studentId: string;
  nickname: string;
  avatarKey: string;
  gradeLevel: number;
  studentTag: string;
  joinedAt: string;
  progressPercent: number;
  masteryBand: MasteryBand;
  lastActiveAt: string | null;
  classMemberships: {
    classId: string;
    name: string;
    gradeLevel: number;
  }[];
}

export interface TeacherClassDetailDto extends TeacherClassSummary {
  students: EnrolledStudentProfileDto[];
}

export interface RoomConfigDto {
  gradeLevel: number;
  topicIds: string[];
  topicTitlesAz: string[];
  questionCount: number;
  durationSec: number;
}

export interface TeacherRoomSummaryDto {
  sessionId: string;
  title: string;
  classId: string | null;
  className: string | null;
  gameMode: RoomGameMode;
  status: RoomStatus;
  roomPin: string | null;
  config: RoomConfigDto;
  participantsCount: number;
  startedAt: string | null;
  pausedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
}

export interface RoomParticipantResultDto {
  studentId: string;
  nickname: string;
  avatarKey: string;
  gameScore: number;
  xpAwarded: number;
  maxStreak: number;
  bossQuestionsCleared: number;
}

export interface TeacherRoomDetailDto extends TeacherRoomSummaryDto {
  participants: RoomParticipantResultDto[];
}

export interface TeacherDashboardOverviewDto {
  totalClasses: number;
  totalStudents: number;
  activeRoomsCount: number;
  recentSessions: TeacherRoomSummaryDto[];
  classPerformance: {
    classId: string;
    name: string;
    gradeLevel: number;
    studentCount: number;
    averageMasteryPercent: number;
    isDemoPlaceholder: boolean;
  }[];
  topicsRequiringAttention: {
    topicCode: string;
    titleAz: string;
    gradeLevel: number;
    averageMasteryPercent: number;
    studentsNeedingSupport: number;
    isDemoPlaceholder: boolean;
  }[];
  hasDemoIndicators: boolean;
}
