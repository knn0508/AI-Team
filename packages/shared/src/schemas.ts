import { z } from 'zod';
import { ROOM_GAME_MODES, ROOM_STATUSES, USER_ROLES } from './roles.js';

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PARENT_SIX_DIGIT_CODE_REGEX = /^[0-9]{6}$/;
export const PERMANENT_CLASS_CODE_REGEX = /^[A-Z0-9]{2,4}-[A-Z0-9]{4,6}$/;
export const INVITATION_CODE_REGEX = /^([0-9]{6}|[A-Z0-9]{2,4}-[A-Z0-9]{4,6}|[A-Z0-9]{6,12})$/;
export const AZ_NAME_REGEX = /^[A-Za-zƏəİıÖöÜüŞşÇçĞğ\s.'-]+$/;

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(EMAIL_REGEX, 'Düzgün email ünvanı daxil edin.');

export const passwordSchema = z
  .string()
  .min(8, 'Şifrə ən azı 8 simvoldan ibarət olmalıdır.')
  .max(128, 'Şifrə ən çox 128 simvol ola bilər.')
  .regex(/[A-Za-zƏəİıÖöÜüŞşÇçĞğ]/, 'Şifrədə ən azı 1 hərf olmalıdır.')
  .regex(/[0-9]/, 'Şifrədə ən azı 1 rəqəm olmalıdır.');

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Şifrəni daxil edin.').max(128),
});

export const registerParentSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Şifrə təkrarını daxil edin.'),
    acceptedTerms: z.literal(true, {
      errorMap: () => ({ message: 'İstifadə şərtləri və məxfilik siyasətini qəbul etməlisiniz.' }),
    }),
    fullName: z
      .string()
      .trim()
      .min(2, 'Ad ən azı 2 hərfdən ibarət olmalıdır.')
      .max(64, 'Ad ən çox 64 simvol ola bilər.')
      .regex(AZ_NAME_REGEX, 'Adda yalnız Azərbaycan əlifbasının hərfləri istifadə oluna bilər.')
      .optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Şifrələr uyğun gəlmir.',
  });

export const registerTeacherSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Ad və soyad ən azı 2 hərfdən ibarət olmalıdır.')
      .max(64, 'Ad və soyad ən çox 64 simvol ola bilər.')
      .regex(AZ_NAME_REGEX, 'Adda yalnız Azərbaycan əlifbasının hərfləri istifadə oluna bilər.'),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Şifrə təkrarını daxil edin.'),
    acceptedTerms: z.literal(true, {
      errorMap: () => ({ message: 'İstifadə şərtləri və məxfilik siyasətini qəbul etməlisiniz.' }),
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Şifrələr uyğun gəlmir.',
  });

export const registerStudentSchema = z
  .object({
    nickname: z
      .string()
      .trim()
      .min(2, 'Ləqəb (ad) ən azı 2 hərfdən ibarət olmalıdır.')
      .max(32, 'Ləqəb ən çox 32 simvol ola bilər.')
      .regex(AZ_NAME_REGEX, 'Ləqəbdə yalnız Azərbaycan əlifbasının hərfləri istifadə oluna bilər.'),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Şifrə təkrarını daxil edin.'),
    invitationCode: z
      .string()
      .trim()
      .toUpperCase()
      .min(6, 'Dəvət kodu ən azı 6 simvol olmalıdır.')
      .max(16, 'Dəvət kodu düzgün formatda deyil.')
      .regex(
        INVITATION_CODE_REGEX,
        'Düzgün valideyn kodu (məs: 482910) və ya sinif kodu (məs: RYZ-6A92) daxil edin.'
      ),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Şifrələr uyğun gəlmir.',
  });

export const validateInvitationCodeSchema = z.object({
  invitationCode: z
    .string()
    .trim()
    .toUpperCase()
    .min(6, 'Dəvət kodu ən azı 6 simvol olmalıdır.')
    .max(16, 'Dəvət kodu düzgün formatda deyil.'),
});

export const createParentInvitationSchema = z.object({
  intendedGrade: z
    .number({ invalid_type_error: 'Sinif səviyyəsini seçin.' })
    .int()
    .min(5, 'Sinif 5–11 aralığında olmalıdır.')
    .max(11, 'Sinif 5–11 aralığında olmalıdır.'),
  labelHint: z.string().trim().max(40, 'Qeyd ən çox 40 simvol ola bilər.').optional(),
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

export const studentEnrollClassSchema = z.object({
  classCode: z
    .string()
    .trim()
    .toUpperCase()
    .min(6, 'Sinif kodunu düzgün daxil edin.')
    .max(16, 'Sinif kodunu düzgün daxil edin.'),
});

export const roomPinJoinSchema = z.object({
  roomPin: z
    .string()
    .trim()
    .regex(/^[0-9]{6}$/, 'Canlı oyun otağının PİN kodu 6 rəqəmli olmalıdır.'),
});

export const healthStatusSchema = z.object({
  service: z.literal('eduquest-api'),
  status: z.enum(['healthy', 'degraded']),
  version: z.string(),
  timestamp: z.string(),
  database: z.enum(['connected', 'disconnected']),
  environment: z.enum(['development', 'test', 'production']),
});

export const userRoleSchema = z.enum(USER_ROLES);

export const updateClassSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Sinif adı ən azı 2 simvol olmalıdır.')
    .max(48, 'Sinif adı ən çox 48 simvol ola bilər.')
    .optional(),
  gradeLevel: z
    .number({ invalid_type_error: 'Sinif səviyyəsi rəqəmlə seçilməlidir.' })
    .int()
    .min(5, 'Sinif 5–11 aralığında olmalıdır.')
    .max(11, 'Sinif 5–11 aralığında olmalıdır.')
    .optional(),
  isJoinLocked: z.boolean().optional(),
});

export const createRoomSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Otaq adı ən azı 2 simvol olmalıdır.')
    .max(64, 'Otaq adı ən çox 64 simvol ola bilər.'),
  classId: z.string().uuid('Düzgün sinif seçin.'),
  gameMode: z.enum(ROOM_GAME_MODES, {
    errorMap: () => ({ message: 'Oyun rejimini seçin.' }),
  }),
  gradeLevel: z
    .number({ invalid_type_error: 'Sinif səviyyəsi seçilməlidir.' })
    .int()
    .min(5, 'Sinif 5–11 aralığında olmalıdır.')
    .max(11, 'Sinif 5–11 aralığında olmalıdır.'),
  topicIds: z
    .array(z.string().uuid())
    .min(1, 'Ən azı 1 mövzu seçilməlidir.')
    .max(6, 'Ən çox 6 mövzu seçilə bilər.'),
  questionCount: z
    .number({ invalid_type_error: 'Sual sayı rəqəm olmalıdır.' })
    .int()
    .min(5, 'Minimum 5 sual seçin.')
    .max(30, 'Maksimum 30 sual seçin.'),
  durationSec: z
    .number({ invalid_type_error: 'Müddət rəqəm olmalıdır.' })
    .int()
    .min(60, 'Minimum müddət 1 dəqiqədir (60 san).')
    .max(3600, 'Maksimum müddət 60 dəqiqədir (3600 san).'),
});

export const transitionRoomStatusSchema = z.object({
  nextStatus: z.enum(ROOM_STATUSES, {
    errorMap: () => ({ message: 'Etibarsız otaq vəziyyəti.' }),
  }),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterParentInput = z.infer<typeof registerParentSchema>;
export type RegisterTeacherInput = z.infer<typeof registerTeacherSchema>;
export type RegisterStudentInput = z.infer<typeof registerStudentSchema>;
export type ValidateInvitationCodeInput = z.infer<typeof validateInvitationCodeSchema>;
export type CreateParentInvitationInput = z.infer<typeof createParentInvitationSchema>;
export type CreateClassInput = z.infer<typeof createClassSchema>;
export type UpdateClassInput = z.infer<typeof updateClassSchema>;
export type CreateRoomInput = z.infer<typeof createRoomSchema>;
export type TransitionRoomStatusInput = z.infer<typeof transitionRoomStatusSchema>;
export type StudentEnrollClassInput = z.infer<typeof studentEnrollClassSchema>;
export type RoomPinJoinInput = z.infer<typeof roomPinJoinSchema>;
export type HealthStatusDto = z.infer<typeof healthStatusSchema>;
