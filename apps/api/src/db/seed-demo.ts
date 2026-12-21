import 'dotenv/config';
import { loadEnv } from '../config/env.js';
import { hashInvitationCode, hashPassword } from '../security/crypto.js';
import { resolveDatabaseAdapter } from './cli-migrate.js';
import { runMigrations } from './migrate.js';

/**
 * Demo accounts seeded STRICTLY in non-production environments.
 * Demo student logs in using normal email + password authentication (NO password bypass).
 * The code "202612" is preserved ONLY as a demo class invitation code (stored cryptographically hashed).
 */
export const DEMO_ACCOUNTS = {
  student: {
    email: 'aylin.demo@eduquest.local',
    password: 'Demo@202612',
    nickname: 'Aylin',
    gradeLevel: 6,
    studentTag: 'AYLIN-2026',
  },
  teacher: {
    email: 'muellim.demo@eduquest.local',
    password: 'Teacher@202612',
    fullName: 'Rəşad Hüseynov',
    classCode: '202612',
    className: '6A Riyaziyyat (Demo)',
  },
  parent: {
    email: 'valideyn.demo@eduquest.local',
    password: 'Parent@202612',
    fullName: 'Leyla Məmmədova',
  },
} as const;

async function main(): Promise<void> {
  const env = loadEnv();
  if (env.NODE_ENV === 'production') {
    throw new Error('Demo hesabları production mühitində əlavə edilə bilməz.');
  }

  const isReset = process.argv.includes('--reset');
  const db = await resolveDatabaseAdapter(env);

  try {
    await runMigrations(db);

    const demoEmails = [
      DEMO_ACCOUNTS.student.email,
      DEMO_ACCOUNTS.teacher.email,
      DEMO_ACCOUNTS.parent.email,
    ];

    await db.withTransaction(async (tx) => {
      if (isReset) {
        await tx.query('DELETE FROM classes WHERE permanent_class_code = $1', [
          DEMO_ACCOUNTS.teacher.classCode,
        ]);
        await tx.query('DELETE FROM users WHERE lower(email) = ANY($1::text[])', [demoEmails]);
      }

      // 1. Seed Demo Teacher + Class with hashed invitation code "202612"
      const teacherHash = await hashPassword(DEMO_ACCOUNTS.teacher.password);
      const teacherUserRes = await tx.query<{ user_id: string }>(
        `INSERT INTO users (role, email, password_hash, full_name, terms_accepted_at)
         VALUES ('teacher', $1, $2, $3, NOW())
         ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, full_name = EXCLUDED.full_name
         RETURNING user_id`,
        [DEMO_ACCOUNTS.teacher.email, teacherHash, DEMO_ACCOUNTS.teacher.fullName]
      );
      const teacherId = teacherUserRes.rows[0]?.user_id as string;
      await tx.query(
        `INSERT INTO teacher_profiles (user_id, primary_subject)
         VALUES ($1, 'mathematics')
         ON CONFLICT (user_id) DO NOTHING`,
        [teacherId]
      );

      const classInviteHash = hashInvitationCode(
        DEMO_ACCOUNTS.teacher.classCode,
        env.INVITE_CODE_PEPPER
      );
      const classRes = await tx.query<{ class_id: string }>(
        `INSERT INTO classes (teacher_user_id, name, grade_level, subject_slug, permanent_class_code, invite_code_hash)
         VALUES ($1, $2, $3, 'mathematics', $4, $5)
         ON CONFLICT (permanent_class_code) DO UPDATE SET invite_code_hash = EXCLUDED.invite_code_hash
         RETURNING class_id`,
        [
          teacherId,
          DEMO_ACCOUNTS.teacher.className,
          DEMO_ACCOUNTS.student.gradeLevel,
          DEMO_ACCOUNTS.teacher.classCode,
          classInviteHash,
        ]
      );
      const classId = classRes.rows[0]?.class_id as string;

      // 2. Seed Demo Parent
      const parentHash = await hashPassword(DEMO_ACCOUNTS.parent.password);
      const parentUserRes = await tx.query<{ user_id: string }>(
        `INSERT INTO users (role, email, password_hash, full_name, terms_accepted_at)
         VALUES ('parent', $1, $2, $3, NOW())
         ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, full_name = EXCLUDED.full_name
         RETURNING user_id`,
        [DEMO_ACCOUNTS.parent.email, parentHash, DEMO_ACCOUNTS.parent.fullName]
      );
      const parentId = parentUserRes.rows[0]?.user_id as string;
      await tx.query(
        'INSERT INTO parent_profiles (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING',
        [parentId]
      );

      // 3. Seed Demo Student (Aylin) with normal email + password login
      const studentHash = await hashPassword(DEMO_ACCOUNTS.student.password);
      const studentUserRes = await tx.query<{ user_id: string }>(
        `INSERT INTO users (role, email, password_hash, full_name, terms_accepted_at)
         VALUES ('student', $1, $2, $3, NOW())
         ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, full_name = EXCLUDED.full_name
         RETURNING user_id`,
        [DEMO_ACCOUNTS.student.email, studentHash, DEMO_ACCOUNTS.student.nickname]
      );
      const studentUserId = studentUserRes.rows[0]?.user_id as string;

      const studentProfileRes = await tx.query<{ student_id: string }>(
        `INSERT INTO student_profiles (user_id, student_tag, pin_hash, activation_status, display_name, grade_level, origin_type)
         VALUES ($1, $2, NULL, 'pending_activation', $3, $4, 'class_code')
         ON CONFLICT (user_id) DO UPDATE SET display_name = EXCLUDED.display_name, grade_level = EXCLUDED.grade_level
         RETURNING student_id`,
        [
          studentUserId,
          DEMO_ACCOUNTS.student.studentTag,
          DEMO_ACCOUNTS.student.nickname,
          DEMO_ACCOUNTS.student.gradeLevel,
        ]
      );
      const studentId = studentProfileRes.rows[0]?.student_id as string;

      await tx.query(
        `INSERT INTO student_wallets (student_id) VALUES ($1) ON CONFLICT DO NOTHING`,
        [studentId]
      );
      await tx.query(
        `INSERT INTO parent_student_links (parent_user_id, student_id, relationship)
         VALUES ($1, $2, 'guardian')
         ON CONFLICT DO NOTHING`,
        [parentId, studentId]
      );
      await tx.query(
        `INSERT INTO class_enrollments (class_id, student_id, status, joined_via)
         VALUES ($1, $2, 'active', 'class_code')
         ON CONFLICT (class_id, student_id) DO UPDATE SET status = 'active'`,
        [classId, studentId]
      );
    });

    console.log(
      JSON.stringify({
        ok: true,
        reset: isReset,
        demoStudentEmail: DEMO_ACCOUNTS.student.email,
        demoTeacherEmail: DEMO_ACCOUNTS.teacher.email,
        demoParentEmail: DEMO_ACCOUNTS.parent.email,
        note: 'Demo class code 202612 is stored cryptographically hashed as a registration invitation code only.',
      })
    );
  } finally {
    await db.close();
  }
}

main().catch((err: unknown) => {
  console.error(err);
  process.exitCode = 1;
});
