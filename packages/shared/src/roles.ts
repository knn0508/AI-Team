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
  student: '/student/home',
  parent: '/parent/dashboard',
  teacher: '/teacher/dashboard',
  admin: '/teacher/dashboard',
};

export const MASTERY_BAND_LABELS_AZ: Record<MasteryBand, string> = {
  insufficient_data: 'Məlumat azdır (<5 cəhd)',
  needs_support: 'Dəstək lazımdır',
  developing: 'İnkişaf edir',
  proficient: 'Yaxşı mənimsəyib',
  mastered: 'Tam mənimsəyib',
};

export interface AuthenticatedSession {
  subjectId: string;
  role: UserRole;
  displayName: string;
  gradeLevel?: number;
  studentTag?: string;
  accessToken: string;
}
