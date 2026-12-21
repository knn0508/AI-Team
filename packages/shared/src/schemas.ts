import { z } from 'zod';
import { ADULT_ROLES, USER_ROLES } from './roles.js';

export const AZ_PHONE_REGEX = /^\+994(50|51|55|70|77|99)[0-9]{7}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PARENT_SIX_DIGIT_CODE_REGEX = /^[0-9]{6}$/;
export const PERMANENT_CLASS_CODE_REGEX = /^[A-Z0-9]{2,4}-[A-Z0-9]{4,6}$/;
export const STUDENT_TAG_REGEX = /^[A-ZƏİÖÜŞÇĞ]{3,12}-[0-9]{4}$/;

export const adultOtpRequestSchema = z.object({
  contact: z
    .string()
    .trim()
    .refine((val) => AZ_PHONE_REGEX.test(val) || EMAIL_REGEX.test(val), {
      message: 'Düzgün Azərbaycan mobil nömrəsi (+994501234567) və ya e-poçt ünvanı daxil edin.',
    }),
  role: z.enum(ADULT_ROLES, {
    errorMap: () => ({ message: 'Rol seçilməlidir (Müəllim və ya Valideyn).' }),
  }),
});

export const adultOtpVerifySchema = adultOtpRequestSchema.extend({
  otp: z
    .string()
    .trim()
    .regex(/^[0-9]{6}$/, 'Təsdiq kodu 6 rəqəmdən ibarət olmalıdır.'),
});

// First-time student activation ONLY: accepts either a 6-digit one-time parent code OR a permanent teacher class code.
export const studentJoinByCodeSchema = z.object({
  joinCode: z
    .string()
    .trim()
    .toUpperCase()
    .refine(
      (val) => PARENT_SIX_DIGIT_CODE_REGEX.test(val) || PERMANENT_CLASS_CODE_REGEX.test(val),
      {
        message:
          '6 rəqəmli valideyn kodunu (məs: 482910) və ya sinif kodunu (məs: RYZ-6A92) düzgün daxil edin.',
      }
    ),
  displayName: z
    .string()
    .trim()
    .min(2, 'Ad ən azı 2 hərfdən ibarət olmalıdır.')
    .max(32, 'Ad ən çox 32 simvol ola bilər.')
    .regex(
      /^[A-Za-zƏəİıÖöÜüŞşÇçĞğ\s.'-]+$/,
      'Adda yalnız Azərbaycan əlifbasının hərfləri istifadə oluna bilər.'
    ),
  pin: z
    .string()
    .trim()
    .regex(/^[0-9]{4}$/, 'Şagird PİN kodu 4 rəqəmdən ibarət olmalıdır.'),
});

// Existing activated student joining an additional class (prevents duplicate student_profiles)
export const studentEnrollClassSchema = z.object({
  classCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(PERMANENT_CLASS_CODE_REGEX, 'Müəllimin daimi sinif kodunu daxil edin (məs: RYZ-6A92).'),
});

export const studentLoginSchema = z.object({
  studentTag: z
    .string()
    .trim()
    .toUpperCase()
    .regex(STUDENT_TAG_REGEX, 'Şagird etiketini düzgün daxil edin (məsələn: QARTAL-4821).'),
  pin: z
    .string()
    .trim()
    .regex(/^[0-9]{4}$/, 'PİN kod 4 rəqəmli olmalıdır.'),
});

export const roomPinJoinSchema = z.object({
  roomPin: z
    .string()
    .trim()
    .regex(/^[0-9]{6}$/, 'Canlı oyun otağının PİN kodu 6 rəqəmli olmalıdır.'),
});

export const createClassSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Sinif adı ən azı 2 simvol olmalıdır.')
    .max(48, 'Sinif adı ən çox 48 simvol ola bilər.'),
  gradeLevel: z
    .number({ invalid_type_error: 'Sinif səviyyəsi rəqəmlə seçilməlidir.' })
    .int()
    .min(5, 'Sinif 5–11 aralığında olmalıdır.')
    .max(11, 'Sinif 5–11 aralığında olmalıdır.'),
  subjectSlug: z.literal('mathematics').default('mathematics'),
});

// Parent pre-creates child profile first -> issues one-time 6-digit activation code
export const parentChildInviteSchema = z.object({
  intendedGrade: z
    .number({ invalid_type_error: 'Sinif səviyyəsini seçin.' })
    .int()
    .min(5, 'Sinif 5–11 aralığında olmalıdır.')
    .max(11, 'Sinif 5–11 aralığında olmalıdır.'),
  childNicknameHint: z
    .string()
    .trim()
    .min(2, 'Övladınızın adını qeyd edin (ən azı 2 hərf).')
    .max(32, 'Ad ən çox 32 simvol ola bilər.')
    .regex(
      /^[A-Za-zƏəİıÖöÜüŞşÇçĞğ\s.'-]+$/,
      'Adda yalnız Azərbaycan əlifbasının hərfləri istifadə oluna bilər.'
    ),
});

export const healthStatusSchema = z.object({
  service: z.literal('eduquest-api'),
  status: z.enum(['healthy', 'degraded']),
  version: z.string(),
  timestamp: z.string(),
  database: z.enum(['connected', 'disconnected']),
  environment: z.enum(['development', 'test', 'production']),
});

export const demoSessionRequestSchema = z.object({
  role: z.enum(USER_ROLES),
});

export type AdultOtpRequestInput = z.infer<typeof adultOtpRequestSchema>;
export type AdultOtpVerifyInput = z.infer<typeof adultOtpVerifySchema>;
export type StudentJoinByCodeInput = z.infer<typeof studentJoinByCodeSchema>;
export type StudentEnrollClassInput = z.infer<typeof studentEnrollClassSchema>;
export type StudentLoginInput = z.infer<typeof studentLoginSchema>;
export type RoomPinJoinInput = z.infer<typeof roomPinJoinSchema>;
export type CreateClassInput = z.infer<typeof createClassSchema>;
export type ParentChildInviteInput = z.infer<typeof parentChildInviteSchema>;
export type HealthStatusDto = z.infer<typeof healthStatusSchema>;
