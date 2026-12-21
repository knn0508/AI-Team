import type {
  AuthUser,
  CreatedParentInvitation,
  InvitationValidationResult,
  ParentChildSummary,
  ParentInvitationSummary,
  RegisterParentInput,
  RegisterStudentInput,
  RegisterTeacherInput,
  StudentSelfProfile,
  TeacherClassSummary,
  UserRole,
} from '@eduquest/shared';
import type { LoadedAppEnv } from '../config/env.js';
import type { DbAdapter, DbTransactionClient } from '../db/client.js';
import { AppError } from '../errors/app-error.js';
import { REFRESH_TOKEN_TTL_SEC, signAccessToken } from '../plugins/auth-context.js';
import {
  generateClassCode,
  generateOpaqueRefreshToken,
  generateParentInvitationCode,
  generateStudentTag,
  hashInvitationCode,
  hashPassword,
  hashRefreshToken,
  verifyPassword,
} from '../security/crypto.js';

export interface CreatedSessionBundle {
  user: AuthUser;
  accessToken: string;
  rawRefreshToken: string;
}

const INVALID_CREDENTIALS_MSG = 'Email və ya şifrə yanlışdır.';
// Precomputed Argon2id dummy hash used when login email does not exist to prevent timing enumeration.
let dummyPasswordHashPromise: Promise<string> | null = null;
function getDummyPasswordHash(): Promise<string> {
  if (!dummyPasswordHashPromise) {
    dummyPasswordHashPromise = hashPassword('EduQuestDummyTimingEqualizer#2026');
  }
  return dummyPasswordHashPromise;
}

function isPgUniqueViolation(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: string }).code === '23505'
  );
}

async function createSessionInTx(
  tx: DbTransactionClient,
  env: LoadedAppEnv,
  user: AuthUser
): Promise<CreatedSessionBundle> {
  const principalType: 'adult' | 'student' = user.role === 'student' ? 'student' : 'adult';
  const rawRefreshToken = generateOpaqueRefreshToken();
  const refreshHash = hashRefreshToken(rawRefreshToken);
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_SEC * 1000).toISOString();

  const sessionRes = await tx.query<{ session_id: string }>(
    `INSERT INTO auth_sessions (principal_type, principal_id, role, refresh_token_hash, expires_at)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING session_id`,
    [principalType, user.userId, user.role, refreshHash, expiresAt]
  );

  const sessionId = sessionRes.rows[0]?.session_id;
  if (!sessionId) {
    throw new AppError('ERR_INTERNAL', 500);
  }

  const accessToken = await signAccessToken(
    {
      sub: user.userId,
      principalType,
      role: user.role,
      sessionId,
    },
    env.JWT_SECRET
  );

  return { user, accessToken, rawRefreshToken };
}

export async function loadAuthUserById(
  db: DbAdapter | DbTransactionClient,
  userId: string
): Promise<AuthUser | null> {
  const res = await db.query<{
    user_id: string;
    role: UserRole;
    email: string | null;
    full_name: string;
    is_active: boolean;
    student_id: string | null;
    grade_level: number | null;
    student_tag: string | null;
  }>(
    `SELECT u.user_id, u.role, u.email, u.full_name, u.is_active,
            sp.student_id, sp.grade_level, sp.student_tag
     FROM users u
     LEFT JOIN student_profiles sp ON sp.user_id = u.user_id
     WHERE u.user_id = $1`,
    [userId]
  );

  const row = res.rows[0];
  if (!row || !row.is_active || !row.email) {
    return null;
  }

  return {
    subjectId: row.user_id,
    userId: row.user_id,
    role: row.role,
    email: row.email,
    displayName: row.full_name,
    studentId: row.student_id ?? undefined,
    gradeLevel: row.grade_level ?? undefined,
    studentTag: row.student_tag ?? undefined,
  };
}

export async function registerParentAccount(
  db: DbAdapter,
  env: LoadedAppEnv,
  input: RegisterParentInput
): Promise<CreatedSessionBundle> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const displayName = input.fullName?.trim() || 'Valideyn';
  const passwordHash = await hashPassword(input.password);

  try {
    return await db.withTransaction(async (tx) => {
      const existing = await tx.query<{ user_id: string }>(
        'SELECT user_id FROM users WHERE lower(email) = $1',
        [normalizedEmail]
      );
      if (existing.rows.length > 0) {
        throw new AppError('ERR_CONFLICT', 409, 'Bu email ünvanı ilə artıq hesab mövcuddur.');
      }

      const userRes = await tx.query<{ user_id: string }>(
        `INSERT INTO users (role, email, password_hash, full_name, terms_accepted_at, last_login_at)
         VALUES ('parent', $1, $2, $3, NOW(), NOW())
         RETURNING user_id`,
        [normalizedEmail, passwordHash, displayName]
      );
      const userId = userRes.rows[0]?.user_id;
      if (!userId) {
        throw new AppError('ERR_INTERNAL', 500);
      }

      await tx.query('INSERT INTO parent_profiles (user_id) VALUES ($1)', [userId]);

      const authUser: AuthUser = {
        subjectId: userId,
        userId,
        role: 'parent',
        email: normalizedEmail,
        displayName,
      };
      return createSessionInTx(tx, env, authUser);
    });
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      throw new AppError('ERR_CONFLICT', 409, 'Bu email ünvanı ilə artıq hesab mövcuddur.');
    }
    throw err;
  }
}

export async function registerTeacherAccount(
  db: DbAdapter,
  env: LoadedAppEnv,
  input: RegisterTeacherInput
): Promise<CreatedSessionBundle> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const fullName = input.fullName.trim();
  const passwordHash = await hashPassword(input.password);

  try {
    return await db.withTransaction(async (tx) => {
      const existing = await tx.query<{ user_id: string }>(
        'SELECT user_id FROM users WHERE lower(email) = $1',
        [normalizedEmail]
      );
      if (existing.rows.length > 0) {
        throw new AppError('ERR_CONFLICT', 409, 'Bu email ünvanı ilə artıq hesab mövcuddur.');
      }

      const userRes = await tx.query<{ user_id: string }>(
        `INSERT INTO users (role, email, password_hash, full_name, terms_accepted_at, last_login_at)
         VALUES ('teacher', $1, $2, $3, NOW(), NOW())
         RETURNING user_id`,
        [normalizedEmail, passwordHash, fullName]
      );
      const userId = userRes.rows[0]?.user_id;
      if (!userId) {
        throw new AppError('ERR_INTERNAL', 500);
      }

      await tx.query('INSERT INTO teacher_profiles (user_id, primary_subject) VALUES ($1, $2)', [
        userId,
        'mathematics',
      ]);

      const authUser: AuthUser = {
        subjectId: userId,
        userId,
        role: 'teacher',
        email: normalizedEmail,
        displayName: fullName,
      };
      return createSessionInTx(tx, env, authUser);
    });
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      throw new AppError('ERR_CONFLICT', 409, 'Bu email ünvanı ilə artıq hesab mövcuddur.');
    }
    throw err;
  }
}

export async function validateInvitationCode(
  db: DbAdapter,
  env: LoadedAppEnv,
  rawCode: string
): Promise<InvitationValidationResult> {
  const codeHash = hashInvitationCode(rawCode, env.INVITE_CODE_PEPPER);

  // 1. Check single-use parent invitation codes (hashed lookup only)
  const inviteRes = await db.query<{
    invite_id: string;
    purpose: string;
    intended_grade: number | null;
    status: string;
    expires_at: string;
    consumed_at: string | null;
  }>(
    `SELECT invite_id, purpose, intended_grade, status, expires_at, consumed_at
     FROM student_invite_codes
     WHERE code_hash = $1`,
    [codeHash]
  );

  const invite = inviteRes.rows[0];
  if (invite) {
    if (invite.status === 'consumed' || invite.consumed_at !== null) {
      return {
        valid: false,
        status: 'consumed',
        kind: invite.purpose === 'teacher_class_invite' ? 'teacher_class' : 'parent',
        messageAz: 'Bu dəvət kodu artıq istifadə olunub.',
      };
    }
    if (invite.status === 'revoked') {
      return {
        valid: false,
        status: 'revoked',
        kind: invite.purpose === 'teacher_class_invite' ? 'teacher_class' : 'parent',
        messageAz: 'Bu dəvət kodu ləğv edilib.',
      };
    }
    if (new Date(invite.expires_at).getTime() <= Date.now() || invite.status === 'expired') {
      return {
        valid: false,
        status: 'expired',
        kind: invite.purpose === 'teacher_class_invite' ? 'teacher_class' : 'parent',
        messageAz: 'Bu dəvət kodunun müddəti bitib.',
      };
    }
    return {
      valid: true,
      status: 'valid',
      kind: invite.purpose === 'teacher_class_invite' ? 'teacher_class' : 'parent',
      gradeLevel: invite.intended_grade ?? undefined,
      messageAz:
        invite.purpose === 'teacher_class_invite'
          ? `Müəllim sinif dəvət kodu təsdiqləndi (${invite.intended_grade ?? 6}-cı sinif).`
          : `Valideyn dəvət kodu təsdiqləndi (${invite.intended_grade ?? 6}-cı sinif).`,
    };
  }

  // 2. Check teacher permanent class invitation code (hashed lookup only)
  const classRes = await db.query<{
    class_id: string;
    grade_level: number;
    is_join_locked: boolean;
    archived_at: string | null;
  }>(
    `SELECT class_id, grade_level, is_join_locked, archived_at
     FROM classes
     WHERE invite_code_hash = $1`,
    [codeHash]
  );

  const cls = classRes.rows[0];
  if (cls) {
    if (cls.archived_at !== null || cls.is_join_locked) {
      return {
        valid: false,
        status: 'revoked',
        kind: 'teacher_class',
        messageAz: 'Bu sinfə yeni şagird qoşulması hazırda bağlıdır.',
      };
    }
    return {
      valid: true,
      status: 'valid',
      kind: 'teacher_class',
      gradeLevel: cls.grade_level,
      messageAz: `Müəllim sinif dəvət kodu təsdiqləndi (${cls.grade_level}-ci sinif).`,
    };
  }

  return {
    valid: false,
    status: 'invalid',
    messageAz: 'Dəvət kodu tapılmadı və ya yanlışdır.',
  };
}

export async function registerStudentAccount(
  db: DbAdapter,
  env: LoadedAppEnv,
  input: RegisterStudentInput
): Promise<CreatedSessionBundle> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const nickname = input.nickname.trim();
  const passwordHash = await hashPassword(input.password);
  const codeHash = hashInvitationCode(input.invitationCode, env.INVITE_CODE_PEPPER);

  try {
    return await db.withTransaction(async (tx) => {
      const existing = await tx.query<{ user_id: string }>(
        'SELECT user_id FROM users WHERE lower(email) = $1',
        [normalizedEmail]
      );
      if (existing.rows.length > 0) {
        throw new AppError('ERR_CONFLICT', 409, 'Bu email ünvanı ilə artıq hesab mövcuddur.');
      }

      // A. Lock & check single-use parent invitation code first
      const inviteRes = await tx.query<{
        invite_id: string;
        purpose: string;
        issuer_user_id: string;
        intended_grade: number | null;
        status: string;
        expires_at: string;
        consumed_at: string | null;
      }>(
        `SELECT invite_id, purpose, issuer_user_id, intended_grade, status, expires_at, consumed_at
         FROM student_invite_codes
         WHERE code_hash = $1
         FOR UPDATE`,
        [codeHash]
      );

      const invite = inviteRes.rows[0];
      if (invite) {
        if (invite.status === 'consumed' || invite.consumed_at !== null) {
          throw new AppError('ERR_CONFLICT', 409, 'Bu dəvət kodu artıq istifadə olunub.');
        }
        if (invite.status === 'revoked') {
          throw new AppError('ERR_FORBIDDEN', 403, 'Bu dəvət kodu ləğv edilib.');
        }
        if (new Date(invite.expires_at).getTime() <= Date.now() || invite.status === 'expired') {
          await tx.query(
            `UPDATE student_invite_codes SET status = 'expired' WHERE invite_id = $1`,
            [invite.invite_id]
          );
          throw new AppError('ERR_FORBIDDEN', 403, 'Bu dəvət kodunun müddəti bitib.');
        }

        const gradeLevel = invite.intended_grade ?? 6;
        const userRes = await tx.query<{ user_id: string }>(
          `INSERT INTO users (role, email, password_hash, full_name, terms_accepted_at, last_login_at)
           VALUES ('student', $1, $2, $3, NOW(), NOW())
           RETURNING user_id`,
          [normalizedEmail, passwordHash, nickname]
        );
        const userId = userRes.rows[0]?.user_id;
        if (!userId) throw new AppError('ERR_INTERNAL', 500);

        const studentTag = generateStudentTag();
        const studentRes = await tx.query<{ student_id: string }>(
          `INSERT INTO student_profiles (user_id, student_tag, pin_hash, activation_status, display_name, grade_level, origin_type)
           VALUES ($1, $2, NULL, 'pending_activation', $3, $4, 'parent_code')
           RETURNING student_id`,
          [userId, studentTag, nickname, gradeLevel]
        );
        const studentId = studentRes.rows[0]?.student_id;
        if (!studentId) throw new AppError('ERR_INTERNAL', 500);

        // Link child strictly to the parent who issued this invitation
        await tx.query(
          `INSERT INTO parent_student_links (parent_user_id, student_id, relationship)
           VALUES ($1, $2, 'guardian')`,
          [invite.issuer_user_id, studentId]
        );

        // Initialize non-academic gamification wallet
        await tx.query(
          `INSERT INTO student_wallets (student_id) VALUES ($1) ON CONFLICT DO NOTHING`,
          [studentId]
        );

        // Mark single-use invitation as consumed atomically
        await tx.query(
          `UPDATE student_invite_codes
           SET status = 'consumed', consumed_at = NOW(), consumed_by_student_id = $2
           WHERE invite_id = $1`,
          [invite.invite_id, studentId]
        );

        const authUser: AuthUser = {
          subjectId: userId,
          userId,
          role: 'student',
          email: normalizedEmail,
          displayName: nickname,
          gradeLevel,
          studentTag,
          studentId,
        };
        return createSessionInTx(tx, env, authUser);
      }

      // B. Otherwise check teacher permanent class invitation code (hashed lookup only)
      const classRes = await tx.query<{
        class_id: string;
        grade_level: number;
        is_join_locked: boolean;
        archived_at: string | null;
      }>(
        `SELECT class_id, grade_level, is_join_locked, archived_at
         FROM classes
         WHERE invite_code_hash = $1
         FOR UPDATE`,
        [codeHash]
      );

      const cls = classRes.rows[0];
      if (!cls) {
        throw new AppError('ERR_NOT_FOUND', 404, 'Dəvət kodu tapılmadı və ya yanlışdır.');
      }
      if (cls.archived_at !== null || cls.is_join_locked) {
        throw new AppError(
          'ERR_FORBIDDEN',
          403,
          'Bu sinfə yeni şagird qoşulması hazırda bağlıdır.'
        );
      }

      const gradeLevel = cls.grade_level;
      const userRes = await tx.query<{ user_id: string }>(
        `INSERT INTO users (role, email, password_hash, full_name, terms_accepted_at, last_login_at)
         VALUES ('student', $1, $2, $3, NOW(), NOW())
         RETURNING user_id`,
        [normalizedEmail, passwordHash, nickname]
      );
      const userId = userRes.rows[0]?.user_id;
      if (!userId) throw new AppError('ERR_INTERNAL', 500);

      const studentTag = generateStudentTag();
      const studentRes = await tx.query<{ student_id: string }>(
        `INSERT INTO student_profiles (user_id, student_tag, pin_hash, activation_status, display_name, grade_level, origin_type)
         VALUES ($1, $2, NULL, 'pending_activation', $3, $4, 'class_code')
         RETURNING student_id`,
        [userId, studentTag, nickname, gradeLevel]
      );
      const studentId = studentRes.rows[0]?.student_id;
      if (!studentId) throw new AppError('ERR_INTERNAL', 500);

      // Enroll student strictly in the class matching this invitation code
      await tx.query(
        `INSERT INTO class_enrollments (class_id, student_id, status, joined_via)
         VALUES ($1, $2, 'active', 'class_code')`,
        [cls.class_id, studentId]
      );

      await tx.query(
        `INSERT INTO student_wallets (student_id) VALUES ($1) ON CONFLICT DO NOTHING`,
        [studentId]
      );

      const authUser: AuthUser = {
        subjectId: userId,
        userId,
        role: 'student',
        email: normalizedEmail,
        displayName: nickname,
        gradeLevel,
        studentTag,
        studentId,
      };
      return createSessionInTx(tx, env, authUser);
    });
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      throw new AppError('ERR_CONFLICT', 409, 'Bu email ünvanı ilə artıq hesab mövcuddur.');
    }
    throw err;
  }
}

export async function loginWithEmailPassword(
  db: DbAdapter,
  env: LoadedAppEnv,
  email: string,
  password: string
): Promise<CreatedSessionBundle> {
  const normalizedEmail = email.trim().toLowerCase();

  const userRes = await db.query<{
    user_id: string;
    role: UserRole;
    email: string;
    password_hash: string | null;
    full_name: string;
    is_active: boolean;
    student_id: string | null;
    grade_level: number | null;
    student_tag: string | null;
  }>(
    `SELECT u.user_id, u.role, u.email, u.password_hash, u.full_name, u.is_active,
            sp.student_id, sp.grade_level, sp.student_tag
     FROM users u
     LEFT JOIN student_profiles sp ON sp.user_id = u.user_id
     WHERE lower(u.email) = $1`,
    [normalizedEmail]
  );

  const row = userRes.rows[0];
  const hashToVerify = row?.password_hash ?? (await getDummyPasswordHash());
  const passwordValid = await verifyPassword(password, hashToVerify);

  if (!row || !row.is_active || !row.password_hash || !passwordValid) {
    throw new AppError('ERR_UNAUTHORIZED', 401, INVALID_CREDENTIALS_MSG);
  }

  return db.withTransaction(async (tx) => {
    await tx.query('UPDATE users SET last_login_at = NOW() WHERE user_id = $1', [row.user_id]);

    const authUser: AuthUser = {
      subjectId: row.user_id,
      userId: row.user_id,
      role: row.role,
      email: row.email,
      displayName: row.full_name,
      studentId: row.student_id ?? undefined,
      gradeLevel: row.grade_level ?? undefined,
      studentTag: row.student_tag ?? undefined,
    };

    return createSessionInTx(tx, env, authUser);
  });
}

export async function createParentInvitation(
  db: DbAdapter,
  env: LoadedAppEnv,
  parentUserId: string,
  intendedGrade: number,
  labelHint?: string
): Promise<CreatedParentInvitation> {
  // Generate unique single-use code and store ONLY its HMAC hash
  let rawCode = '';
  let codeHash = '';
  for (let attempt = 0; attempt < 5; attempt++) {
    rawCode = generateParentInvitationCode();
    codeHash = hashInvitationCode(rawCode, env.INVITE_CODE_PEPPER);
    const exists = await db.query<{ invite_id: string }>(
      'SELECT invite_id FROM student_invite_codes WHERE code_hash = $1',
      [codeHash]
    );
    if (exists.rows.length === 0) break;
  }

  const expiresAt = new Date(Date.now() + 72 * 3600 * 1000).toISOString(); // 72h validity

  const res = await db.query<{
    invite_id: string;
    intended_grade: number;
    label_hint: string | null;
    status: 'active' | 'consumed' | 'revoked' | 'expired';
    expires_at: string;
    consumed_at: string | null;
    created_at: string;
  }>(
    `INSERT INTO student_invite_codes
       (code_hash, purpose, issuer_user_id, intended_grade, label_hint, status, expires_at)
     VALUES ($1, 'parent_create_child', $2, $3, $4, 'active', $5)
     RETURNING invite_id, intended_grade, label_hint, status, expires_at, consumed_at, created_at`,
    [codeHash, parentUserId, intendedGrade, labelHint?.trim() || null, expiresAt]
  );

  const row = res.rows[0];
  if (!row) {
    throw new AppError('ERR_INTERNAL', 500);
  }

  return {
    inviteId: row.invite_id,
    intendedGrade: row.intended_grade,
    labelHint: row.label_hint,
    status: row.status,
    expiresAt: row.expires_at,
    consumedAt: row.consumed_at,
    createdAt: row.created_at,
    rawCode,
  };
}

export async function listParentInvitations(
  db: DbAdapter,
  parentUserId: string
): Promise<ParentInvitationSummary[]> {
  const res = await db.query<{
    invite_id: string;
    intended_grade: number | null;
    label_hint: string | null;
    status: 'active' | 'consumed' | 'revoked' | 'expired';
    expires_at: string;
    consumed_at: string | null;
    created_at: string;
  }>(
    `SELECT invite_id, intended_grade, label_hint, status, expires_at, consumed_at, created_at
     FROM student_invite_codes
     WHERE issuer_user_id = $1
       AND purpose = 'parent_create_child'
     ORDER BY created_at DESC`,
    [parentUserId]
  );

  return res.rows.map((row) => {
    const isPastExpiry =
      row.status === 'active' && new Date(row.expires_at).getTime() <= Date.now();
    return {
      inviteId: row.invite_id,
      intendedGrade: row.intended_grade ?? 6,
      labelHint: row.label_hint,
      status: isPastExpiry ? 'expired' : row.status,
      expiresAt: row.expires_at,
      consumedAt: row.consumed_at,
      createdAt: row.created_at,
    };
  });
}

export async function revokeParentInvitation(
  db: DbAdapter,
  parentUserId: string,
  inviteId: string
): Promise<void> {
  const res = await db.query<{ invite_id: string }>(
    `UPDATE student_invite_codes
     SET status = 'revoked'
     WHERE invite_id = $1
       AND issuer_user_id = $2
       AND status = 'active'
     RETURNING invite_id`,
    [inviteId, parentUserId]
  );

  if (res.rows.length === 0) {
    throw new AppError('ERR_NOT_FOUND', 404, 'Aktiv dəvət kodu tapılmadı.');
  }
}

export async function listParentChildren(
  db: DbAdapter,
  parentUserId: string
): Promise<ParentChildSummary[]> {
  const res = await db.query<{
    student_id: string;
    display_name: string;
    grade_level: number;
    student_tag: string;
    origin_type: string;
    created_at: string;
  }>(
    `SELECT sp.student_id, sp.display_name, sp.grade_level, sp.student_tag, sp.origin_type, sp.created_at
     FROM parent_student_links psl
     JOIN student_profiles sp ON sp.student_id = psl.student_id
     WHERE psl.parent_user_id = $1
     ORDER BY sp.created_at DESC`,
    [parentUserId]
  );

  return res.rows.map((r) => ({
    studentId: r.student_id,
    displayName: r.display_name,
    gradeLevel: r.grade_level,
    studentTag: r.student_tag,
    originType: r.origin_type,
    createdAt: r.created_at,
  }));
}

export async function createTeacherClass(
  db: DbAdapter,
  env: LoadedAppEnv,
  teacherUserId: string,
  name: string,
  gradeLevel: number
): Promise<TeacherClassSummary> {
  let code = '';
  let codeHash = '';
  for (let attempt = 0; attempt < 5; attempt++) {
    code = generateClassCode(gradeLevel);
    codeHash = hashInvitationCode(code, env.INVITE_CODE_PEPPER);
    const exists = await db.query<{ class_id: string }>(
      'SELECT class_id FROM classes WHERE permanent_class_code = $1 OR invite_code_hash = $2',
      [code, codeHash]
    );
    if (exists.rows.length === 0) break;
  }

  const res = await db.query<{
    class_id: string;
    name: string;
    grade_level: number;
    subject_slug: string;
    permanent_class_code: string;
    is_join_locked: boolean;
    created_at: string;
  }>(
    `INSERT INTO classes (teacher_user_id, name, grade_level, subject_slug, permanent_class_code, invite_code_hash)
     VALUES ($1, $2, $3, 'mathematics', $4, $5)
     RETURNING class_id, name, grade_level, subject_slug, permanent_class_code, is_join_locked, created_at`,
    [teacherUserId, name.trim(), gradeLevel, code, codeHash]
  );

  const row = res.rows[0];
  if (!row) throw new AppError('ERR_INTERNAL', 500);

  return {
    classId: row.class_id,
    name: row.name,
    gradeLevel: row.grade_level,
    subjectSlug: row.subject_slug,
    permanentClassCode: row.permanent_class_code,
    isJoinLocked: row.is_join_locked,
    studentCount: 0,
    createdAt: row.created_at,
  };
}

export async function listTeacherClasses(
  db: DbAdapter,
  teacherUserId: string
): Promise<TeacherClassSummary[]> {
  const res = await db.query<{
    class_id: string;
    name: string;
    grade_level: number;
    subject_slug: string;
    permanent_class_code: string;
    is_join_locked: boolean;
    student_count: string;
    created_at: string;
  }>(
    `SELECT c.class_id, c.name, c.grade_level, c.subject_slug, c.permanent_class_code,
            c.is_join_locked, c.created_at,
            COUNT(ce.student_id) FILTER (WHERE ce.status = 'active') AS student_count
     FROM classes c
     LEFT JOIN class_enrollments ce ON ce.class_id = c.class_id
     WHERE c.teacher_user_id = $1 AND c.archived_at IS NULL
     GROUP BY c.class_id
     ORDER BY c.created_at DESC`,
    [teacherUserId]
  );

  return res.rows.map((r) => ({
    classId: r.class_id,
    name: r.name,
    gradeLevel: r.grade_level,
    subjectSlug: r.subject_slug,
    permanentClassCode: r.permanent_class_code,
    isJoinLocked: r.is_join_locked,
    studentCount: Number(r.student_count),
    createdAt: r.created_at,
  }));
}

export async function getStudentSelfProfile(
  db: DbAdapter,
  userId: string
): Promise<StudentSelfProfile> {
  const studentRes = await db.query<{
    student_id: string;
    display_name: string;
    grade_level: number;
    student_tag: string;
    avatar_key: string;
    origin_type: string;
  }>(
    `SELECT student_id, display_name, grade_level, student_tag, avatar_key, origin_type
     FROM student_profiles
     WHERE user_id = $1`,
    [userId]
  );

  const student = studentRes.rows[0];
  if (!student) {
    throw new AppError('ERR_NOT_FOUND', 404, 'Şagird profili tapılmadı.');
  }

  const classesRes = await db.query<{
    class_id: string;
    name: string;
    grade_level: number;
    subject_slug: string;
  }>(
    `SELECT c.class_id, c.name, c.grade_level, c.subject_slug
     FROM class_enrollments ce
     JOIN classes c ON c.class_id = ce.class_id
     WHERE ce.student_id = $1 AND ce.status = 'active' AND c.archived_at IS NULL
     ORDER BY c.created_at DESC`,
    [student.student_id]
  );

  return {
    studentId: student.student_id,
    displayName: student.display_name,
    gradeLevel: student.grade_level,
    studentTag: student.student_tag,
    avatarKey: student.avatar_key,
    originType: student.origin_type,
    classes: classesRes.rows.map((c) => ({
      classId: c.class_id,
      name: c.name,
      gradeLevel: c.grade_level,
      subjectSlug: c.subject_slug,
    })),
  };
}

export async function enrollExistingStudentByClassCode(
  db: DbAdapter,
  env: LoadedAppEnv,
  userId: string,
  rawClassCode: string
): Promise<StudentSelfProfile> {
  const codeHash = hashInvitationCode(rawClassCode, env.INVITE_CODE_PEPPER);

  await db.withTransaction(async (tx) => {
    const studentRes = await tx.query<{ student_id: string }>(
      'SELECT student_id FROM student_profiles WHERE user_id = $1',
      [userId]
    );
    const studentId = studentRes.rows[0]?.student_id;
    if (!studentId) {
      throw new AppError('ERR_NOT_FOUND', 404, 'Şagird profili tapılmadı.');
    }

    const classRes = await tx.query<{
      class_id: string;
      is_join_locked: boolean;
      archived_at: string | null;
    }>(
      `SELECT class_id, is_join_locked, archived_at
       FROM classes
       WHERE invite_code_hash = $1`,
      [codeHash]
    );
    const cls = classRes.rows[0];
    if (!cls) {
      throw new AppError('ERR_NOT_FOUND', 404, 'Sinif kodu tapılmadı.');
    }
    if (cls.archived_at !== null || cls.is_join_locked) {
      throw new AppError('ERR_FORBIDDEN', 403, 'Bu sinfə qoşulma hazırda bağlıdır.');
    }

    await tx.query(
      `INSERT INTO class_enrollments (class_id, student_id, status, joined_via)
       VALUES ($1, $2, 'active', 'class_code')
       ON CONFLICT (class_id, student_id)
       DO UPDATE SET status = 'active'`,
      [cls.class_id, studentId]
    );
  });

  return getStudentSelfProfile(db, userId);
}
