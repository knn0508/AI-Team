export const APP_ERROR_CODES = [
  'ERR_VALIDATION',
  'ERR_UNAUTHORIZED',
  'ERR_FORBIDDEN',
  'ERR_NOT_FOUND',
  'ERR_RATE_LIMITED',
  'ERR_CONFLICT',
  'ERR_DB_UNAVAILABLE',
  'ERR_AI_NOT_CONFIGURED',
  'ERR_AI_UNAVAILABLE',
  'ERR_AI_TIMEOUT',
  'ERR_AI_SCHEMA_INVALID',
  'ERR_INTERNAL',
] as const;

export type AppErrorCode = (typeof APP_ERROR_CODES)[number];

export const ERROR_MESSAGES_AZ: Record<AppErrorCode, string> = {
  ERR_VALIDATION: 'Daxil edilən məlumatlar düzgün deyil.',
  ERR_UNAUTHORIZED: 'Davam etmək üçün hesabınıza daxil olun.',
  ERR_FORBIDDEN: 'Bu bölməyə giriş icazəniz yoxdur.',
  ERR_NOT_FOUND: 'Axtardığınız məlumat tapılmadı.',
  ERR_RATE_LIMITED: 'Çox sayda sorğu göndərildi. Zəhmət olmasa bir qədər gözləyin.',
  ERR_CONFLICT: 'Bu məlumat artıq sistemdə mövcuddur.',
  ERR_DB_UNAVAILABLE: 'Verilənlər bazası ilə əlaqə müvəqqəti əlçatmazdır.',
  ERR_AI_NOT_CONFIGURED: 'AI sual yaratma provayderi konfiqurasiya edilməyib.',
  ERR_AI_UNAVAILABLE: 'AI provayderi hazırda əlçatan deyil.',
  ERR_AI_TIMEOUT: 'AI sual yaratma sorğusu vaxt aşımına uğradı.',
  ERR_AI_SCHEMA_INVALID: 'AI cavabı tələb olunan sual strukturuna uyğun deyil.',
  ERR_INTERNAL: 'Gözlənilməz sistem xətası baş verdi.',
};

export interface ApiErrorDetail {
  field?: string;
  messageAz: string;
}

export interface ApiErrorResponse {
  ok: false;
  error: {
    code: AppErrorCode;
    messageAz: string;
    details?: ApiErrorDetail[];
    requestId?: string;
  };
}

export interface ApiSuccessResponse<T> {
  ok: true;
  data: T;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;
