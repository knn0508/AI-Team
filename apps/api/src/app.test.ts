import { getTableConfig, PgTable } from 'drizzle-orm/pg-core';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from './build-app.js';
import { loadEnv } from './config/env.js';
import { createPgPoolAdapter, type DbAdapter } from './db/client.js';
import { createPgliteAdapter } from './db/cli-migrate.js';
import { runMigrations } from './db/migrate.js';
import * as drizzleSchema from './db/schema.js';
import { hashInvitationCode, hashPassword, verifyPassword } from './security/crypto.js';
import type { AiQuestionProvider } from './services/ai-provider.js';
import { createTeacherRoom } from './services/teacher-service.js';

function cookieHeaderFrom(res: { cookies: { name: string; value: string }[] }): string {
  return res.cookies.map((c) => `${c.name}=${c.value}`).join('; ');
}

function cookieValue(res: { cookies: { name: string; value: string }[] }, name: string): string {
  return res.cookies.find((c) => c.name === name)?.value ?? '';
}

describe('@eduquest/api Phase 2 Email+Password Auth, Invitations & Security', () => {
  let db: DbAdapter;
  let app: FastifyInstance;
  const runId = `${Date.now()}-${Math.floor(Math.random() * 10_000)}`;
  const createdEmails: string[] = [];
  const createdClassCodes: string[] = [];

  const env = loadEnv({
    NODE_ENV: 'test',
    JWT_SECRET: 'test_only_random_jwt_secret_with_at_least_32_chars',
    INVITE_CODE_PEPPER: 'test_only_random_invite_pepper_at_least_32_chars',
    PIN_PEPPER: 'test_only_random_pin_pepper_with_at_least_32_chars',
    DATABASE_URL: process.env.DATABASE_URL,
  });

  beforeAll(async () => {
    db = env.DATABASE_URL ? createPgPoolAdapter(env.DATABASE_URL) : await createPgliteAdapter();
    await runMigrations(db);
    // Idempotency check
    const secondRun = await runMigrations(db);
    expect(secondRun.applied).toHaveLength(0);
    app = await buildApp({ env, db });
  });

  afterAll(async () => {
    for (const code of createdClassCodes) {
      await db.query('DELETE FROM classes WHERE permanent_class_code = $1', [code]);
    }
    if (createdEmails.length > 0) {
      await db.query(
        `DELETE FROM game_sessions
         WHERE host_teacher_id IN (SELECT user_id FROM users WHERE lower(email) = ANY($1::text[]))`,
        [createdEmails]
      );
      await db.query('DELETE FROM users WHERE lower(email) = ANY($1::text[])', [createdEmails]);
    }
    await app.close();
    await db.close();
  });

  it('maintains 100% table and column parity between SQL migrations (001-003) and Drizzle schema.ts', async () => {
    const sqlColsResult = await db.query<{ table_name: string; column_name: string }>(`
      SELECT table_name, column_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name <> 'schema_migrations'
    `);

    const sqlTableMap = new Map<string, Set<string>>();
    for (const row of sqlColsResult.rows) {
      const set = sqlTableMap.get(row.table_name) ?? new Set<string>();
      set.add(row.column_name);
      sqlTableMap.set(row.table_name, set);
    }

    const drizzleTables = Object.values(drizzleSchema as Record<string, unknown>).filter(
      (val): val is PgTable => val instanceof PgTable
    );

    expect(drizzleTables.length).toBe(sqlTableMap.size);

    for (const table of drizzleTables) {
      const cfg = getTableConfig(table);
      const actualSqlCols = sqlTableMap.get(cfg.name);
      expect(actualSqlCols, `Missing SQL table: ${cfg.name}`).toBeDefined();
      const drizzleColNames = new Set(cfg.columns.map((c) => c.name));
      expect(drizzleColNames).toEqual(actualSqlCols);
    }
  });

  it('hashes passwords securely with Argon2id and never returns plaintext passwords or tokens', async () => {
    const hash = await hashPassword('SecurePass123');
    expect(hash.startsWith('$argon2id$')).toBe(true);
    expect(await verifyPassword('SecurePass123', hash)).toBe(true);
    expect(await verifyPassword('WrongPass123', hash)).toBe(false);
  });

  it('runs full Parent Workflow A + Parent Invitation -> Student Workflow C (single-use, hashed)', async () => {
    const parentEmail = `parent-${runId}@eduquest.test`;
    const childEmail = `student-parent-${runId}@eduquest.test`;
    createdEmails.push(parentEmail, childEmail);

    // 1. Register parent
    const regParent = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register/parent',
      headers: { 'x-client-type': 'web' },
      payload: {
        email: parentEmail,
        password: 'ParentPassword1',
        confirmPassword: 'ParentPassword1',
        acceptedTerms: true,
      },
    });
    expect(regParent.statusCode).toBe(201);
    const parentBody = regParent.json();
    expect(parentBody.ok).toBe(true);
    expect(parentBody.data.user.role).toBe('parent');
    expect(parentBody.data.accessToken).toBeUndefined();
    expect(parentBody.data.user.passwordHash).toBeUndefined();

    // Verify HttpOnly cookies set
    const accessCookieObj = regParent.cookies.find((c) => c.name === 'eq_access');
    const refreshCookieObj = regParent.cookies.find((c) => c.name === 'eq_refresh');
    expect(accessCookieObj?.httpOnly).toBe(true);
    expect(refreshCookieObj?.httpOnly).toBe(true);

    // Confirm password is stored hashed in PostgreSQL (never plaintext)
    const dbUser = await db.query<{ password_hash: string }>(
      'SELECT password_hash FROM users WHERE lower(email) = $1',
      [parentEmail]
    );
    expect(dbUser.rows[0]?.password_hash.startsWith('$argon2id$')).toBe(true);
    expect(dbUser.rows[0]?.password_hash).not.toContain('ParentPassword1');

    // Duplicate email rejection
    const dupParent = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register/parent',
      headers: { 'x-client-type': 'web' },
      payload: {
        email: parentEmail,
        password: 'ParentPassword1',
        confirmPassword: 'ParentPassword1',
        acceptedTerms: true,
      },
    });
    expect(dupParent.statusCode).toBe(409);

    // Invalid credentials return generic error
    const badLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      headers: { 'x-client-type': 'web' },
      payload: { email: parentEmail, password: 'WrongPassword1' },
    });
    expect(badLogin.statusCode).toBe(401);
    expect(badLogin.json().error.messageAz).toBe('Email və ya şifrə yanlışdır.');

    // Parent creates single-use invitation
    const inviteRes = await app.inject({
      method: 'POST',
      url: '/api/v1/parent/invitations',
      headers: { 'x-client-type': 'web', cookie: cookieHeaderFrom(regParent) },
      payload: { intendedGrade: 6, labelHint: 'Aylin üçün' },
    });
    expect(inviteRes.statusCode).toBe(201);
    const rawInviteCode = inviteRes.json().data.rawCode as string;
    const inviteId = inviteRes.json().data.inviteId as string;
    expect(rawInviteCode).toBeTruthy();

    // Verify raw invitation code is NOT stored in database (only HMAC hash)
    const dbInvite = await db.query<{ code_hash: string }>(
      'SELECT code_hash FROM student_invite_codes WHERE invite_id = $1',
      [inviteId]
    );
    expect(dbInvite.rows[0]?.code_hash).not.toBe(rawInviteCode);
    expect(dbInvite.rows[0]?.code_hash).toBe(
      hashInvitationCode(rawInviteCode, env.INVITE_CODE_PEPPER)
    );

    // Validate preview endpoint identifies valid parent invitation without leaking parent email
    const validateRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/invitations/validate',
      payload: { invitationCode: rawInviteCode },
    });
    expect(validateRes.statusCode).toBe(200);
    expect(validateRes.json().data.valid).toBe(true);
    expect(validateRes.json().data.kind).toBe('parent');
    expect(JSON.stringify(validateRes.json())).not.toContain(parentEmail);

    // Register student using parent invitation
    const regStudent = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register/student',
      headers: { 'x-client-type': 'web' },
      payload: {
        nickname: 'Aylin',
        email: childEmail,
        password: 'StudentPassword1',
        confirmPassword: 'StudentPassword1',
        invitationCode: rawInviteCode,
      },
    });
    expect(regStudent.statusCode).toBe(201);
    expect(regStudent.json().data.user.role).toBe('student');
    expect(regStudent.json().data.user.gradeLevel).toBe(6);

    // Reusing consumed single-use parent invitation MUST fail
    const reuseRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register/student',
      headers: { 'x-client-type': 'web' },
      payload: {
        nickname: 'Second',
        email: `second-${runId}@eduquest.test`,
        password: 'StudentPassword1',
        confirmPassword: 'StudentPassword1',
        invitationCode: rawInviteCode,
      },
    });
    expect(reuseRes.statusCode).toBe(409);

    // Student cannot access parent or teacher endpoints (403)
    const studentCookies = cookieHeaderFrom(regStudent);
    const forbiddenParent = await app.inject({
      method: 'GET',
      url: '/api/v1/parent/invitations',
      headers: { cookie: studentCookies },
    });
    expect(forbiddenParent.statusCode).toBe(403);

    const forbiddenTeacher = await app.inject({
      method: 'GET',
      url: '/api/v1/teacher/classes',
      headers: { cookie: studentCookies },
    });
    expect(forbiddenTeacher.statusCode).toBe(403);

    // Student logs out -> session is revoked -> /auth/me fails with 401
    const logoutStudent = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/logout',
      headers: { 'x-client-type': 'web', cookie: studentCookies },
    });
    expect(logoutStudent.statusCode).toBe(200);

    const meRevoked = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: { cookie: studentCookies },
    });
    expect(meRevoked.statusCode).toBe(401);

    // Student logs back in using ONLY email and password (no invitation code required!)
    const studentLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      headers: { 'x-client-type': 'web' },
      payload: { email: childEmail, password: 'StudentPassword1' },
    });
    expect(studentLogin.statusCode).toBe(200);
    expect(studentLogin.json().data.user.role).toBe('student');

    // Parent can see the linked child
    const childrenRes = await app.inject({
      method: 'GET',
      url: '/api/v1/parent/children',
      headers: { cookie: cookieHeaderFrom(regParent) },
    });
    expect(childrenRes.statusCode).toBe(200);
    expect(childrenRes.json().data.length).toBe(1);
    expect(childrenRes.json().data[0].displayName).toBe('Aylin');
  });

  it('runs full Teacher Workflow B + Class Invitation -> Student Workflow D & blocks expired/revoked invites', async () => {
    const teacherEmail = `teacher-${runId}@eduquest.test`;
    const studentEmail = `student-class-${runId}@eduquest.test`;
    createdEmails.push(teacherEmail, studentEmail);

    // 1. Register teacher
    const regTeacher = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register/teacher',
      headers: { 'x-client-type': 'web' },
      payload: {
        fullName: 'Rəşad Hüseynov',
        email: teacherEmail,
        password: 'TeacherPassword1',
        confirmPassword: 'TeacherPassword1',
        acceptedTerms: true,
      },
    });
    expect(regTeacher.statusCode).toBe(201);
    expect(regTeacher.json().data.user.role).toBe('teacher');
    const teacherCookies = cookieHeaderFrom(regTeacher);

    // Teacher cannot access parent endpoint
    const teacherParentForbidden = await app.inject({
      method: 'GET',
      url: '/api/v1/parent/invitations',
      headers: { cookie: teacherCookies },
    });
    expect(teacherParentForbidden.statusCode).toBe(403);

    // Teacher creates class with permanent code
    const createCls = await app.inject({
      method: 'POST',
      url: '/api/v1/teacher/classes',
      headers: { 'x-client-type': 'web', cookie: teacherCookies },
      payload: { name: '7A Riyaziyyat', gradeLevel: 7 },
    });
    expect(createCls.statusCode).toBe(201);
    const classCode = createCls.json().data.permanentClassCode as string;
    const classId = createCls.json().data.classId as string;
    createdClassCodes.push(classCode);

    // Student registers via teacher's class code
    const regStudent = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register/student',
      headers: { 'x-client-type': 'web' },
      payload: {
        nickname: 'Murad',
        email: studentEmail,
        password: 'MuradPassword1',
        confirmPassword: 'MuradPassword1',
        invitationCode: classCode,
      },
    });
    expect(regStudent.statusCode).toBe(201);
    expect(regStudent.json().data.user.gradeLevel).toBe(7);

    // Student profile shows enrolled strictly in that class
    const profileRes = await app.inject({
      method: 'GET',
      url: '/api/v1/student/profile',
      headers: { cookie: cookieHeaderFrom(regStudent) },
    });
    expect(profileRes.statusCode).toBe(200);
    expect(profileRes.json().data.classes).toHaveLength(1);
    expect(profileRes.json().data.classes[0].classId).toBe(classId);

    // Invalid invitation code fails cleanly
    const badInvite = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register/student',
      headers: { 'x-client-type': 'web' },
      payload: {
        nickname: 'Invalid',
        email: `bad-inv-${runId}@eduquest.test`,
        password: 'Password123',
        confirmPassword: 'Password123',
        invitationCode: 'ZZZZZZ99',
      },
    });
    expect(badInvite.statusCode).toBe(404);

    // Expired invitation rejected
    const expiredCode = `EXP${Math.floor(10000 + Math.random() * 89999)}`;
    const teacherId = regTeacher.json().data.user.userId as string;
    await db.query(
      `INSERT INTO student_invite_codes (code_hash, purpose, issuer_user_id, intended_grade, status, expires_at)
       VALUES ($1, 'parent_create_child', $2, 6, 'active', NOW() - INTERVAL '1 hour')`,
      [hashInvitationCode(expiredCode, env.INVITE_CODE_PEPPER), teacherId]
    );
    const expCheck = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/invitations/validate',
      payload: { invitationCode: expiredCode },
    });
    expect(expCheck.json().data.valid).toBe(false);
    expect(expCheck.json().data.status).toBe('expired');

    const expReg = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register/student',
      headers: { 'x-client-type': 'web' },
      payload: {
        nickname: 'ExpiredKid',
        email: `exp-${runId}@eduquest.test`,
        password: 'Password123',
        confirmPassword: 'Password123',
        invitationCode: expiredCode,
      },
    });
    expect(expReg.statusCode).toBe(403);

    // Cookie refresh rotation issues a new refresh cookie
    const oldRefresh = cookieValue(regTeacher, 'eq_refresh');
    const refreshed = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/token/refresh',
      headers: { 'x-client-type': 'web' },
      cookies: { eq_refresh: oldRefresh },
    });
    expect(refreshed.statusCode).toBe(200);
    expect(cookieValue(refreshed, 'eq_refresh')).not.toBe(oldRefresh);
  });

  it('enforces Phase 3 classroom permissions, code rotation/revoke, multi-class membership, privacy, PIN collision retry, and room lifecycle', async () => {
    const teacherAEmail = `teacher-p3-a-${runId}@eduquest.test`;
    const teacherBEmail = `teacher-p3-b-${runId}@eduquest.test`;
    const studentEmail = `student-p3-${runId}@eduquest.test`;
    const blockedStudentEmail = `student-p3-blk-${runId}@eduquest.test`;
    createdEmails.push(teacherAEmail, teacherBEmail, studentEmail, blockedStudentEmail);

    const registerTeacher = async (email: string, fullName: string) => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/register/teacher',
        headers: { 'x-client-type': 'web' },
        payload: {
          fullName,
          email,
          password: 'TeacherPassword1',
          confirmPassword: 'TeacherPassword1',
          acceptedTerms: true,
        },
      });
      expect(res.statusCode).toBe(201);
      return {
        cookies: cookieHeaderFrom(res),
        userId: res.json().data.user.userId as string,
      };
    };

    const teacherA = await registerTeacher(teacherAEmail, 'Nigar Əliyeva');
    const teacherB = await registerTeacher(teacherBEmail, 'Kamran Quliyev');

    // Seeded Azerbaijani curriculum topics available for grade 6
    const topicsRes = await app.inject({
      method: 'GET',
      url: '/api/v1/curriculum/topics?grade=6',
      headers: { cookie: teacherA.cookies },
    });
    expect(topicsRes.statusCode).toBe(200);
    const topics = topicsRes.json().data as { topicId: string; titleAz: string }[];
    expect(topics.length).toBeGreaterThan(0);
    const firstTopic = topics[0];
    if (!firstTopic) {
      throw new Error('Expected at least one seeded grade 6 curriculum topic.');
    }
    const topicId = firstTopic.topicId;

    // Teacher A creates two classes
    const cls1Res = await app.inject({
      method: 'POST',
      url: '/api/v1/teacher/classes',
      headers: { 'x-client-type': 'web', cookie: teacherA.cookies },
      payload: { name: '6A Riyaziyyat', gradeLevel: 6 },
    });
    expect(cls1Res.statusCode).toBe(201);
    const class1Id = cls1Res.json().data.classId as string;
    const oldCode1 = cls1Res.json().data.permanentClassCode as string;
    createdClassCodes.push(oldCode1);

    const cls2Res = await app.inject({
      method: 'POST',
      url: '/api/v1/teacher/classes',
      headers: { 'x-client-type': 'web', cookie: teacherA.cookies },
      payload: { name: '6B Dərnək', gradeLevel: 6 },
    });
    expect(cls2Res.statusCode).toBe(201);
    const class2Id = cls2Res.json().data.classId as string;
    const code2 = cls2Res.json().data.permanentClassCode as string;
    createdClassCodes.push(code2);

    // Update class name and grade
    const patchRes = await app.inject({
      method: 'PATCH',
      url: `/api/v1/teacher/classes/${class1Id}`,
      headers: { 'x-client-type': 'web', cookie: teacherA.cookies },
      payload: { name: '6A Əsas', gradeLevel: 6 },
    });
    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.json().data.name).toBe('6A Əsas');

    // Regenerate class 1 code -> old code must fail student registration
    const regenRes = await app.inject({
      method: 'POST',
      url: `/api/v1/teacher/classes/${class1Id}/code/regenerate`,
      headers: { 'x-client-type': 'web', cookie: teacherA.cookies },
    });
    expect(regenRes.statusCode).toBe(200);
    const newCode1 = regenRes.json().data.permanentClassCode as string;
    expect(newCode1).not.toBe(oldCode1);
    createdClassCodes.push(newCode1);

    const oldCodeAttempt = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register/student',
      headers: { 'x-client-type': 'web' },
      payload: {
        nickname: 'OldCode',
        email: blockedStudentEmail,
        password: 'StudentPassword1',
        confirmPassword: 'StudentPassword1',
        invitationCode: oldCode1,
      },
    });
    expect(oldCodeAttempt.statusCode).toBe(404);

    // Student registers via new code of class 1
    const regStudent = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register/student',
      headers: { 'x-client-type': 'web' },
      payload: {
        nickname: 'Ləman',
        email: studentEmail,
        password: 'StudentPassword1',
        confirmPassword: 'StudentPassword1',
        invitationCode: newCode1,
      },
    });
    expect(regStudent.statusCode).toBe(201);
    const studentCookies = cookieHeaderFrom(regStudent);
    const studentId = regStudent.json().data.user.studentId as string;

    // Multi-class membership: also enroll Ləman in class 2 via real student enroll endpoint
    const enroll2Res = await app.inject({
      method: 'POST',
      url: '/api/v1/student/enroll',
      headers: { 'x-client-type': 'web', cookie: studentCookies },
      payload: { classCode: code2 },
    });
    expect(enroll2Res.statusCode).toBe(200);

    // Revoke class 1 code -> class becomes join-locked and rejects new student registrations
    const revokeRes = await app.inject({
      method: 'POST',
      url: `/api/v1/teacher/classes/${class1Id}/code/revoke`,
      headers: { 'x-client-type': 'web', cookie: teacherA.cookies },
    });
    expect(revokeRes.statusCode).toBe(200);
    expect(revokeRes.json().data.isJoinLocked).toBe(true);
    const revokedCode1 = revokeRes.json().data.permanentClassCode as string;
    createdClassCodes.push(revokedCode1);

    const lockedAttempt = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register/student',
      headers: { 'x-client-type': 'web' },
      payload: {
        nickname: 'Locked',
        email: blockedStudentEmail,
        password: 'StudentPassword1',
        confirmPassword: 'StudentPassword1',
        invitationCode: revokedCode1,
      },
    });
    // Revoked class code has invite_code_hash cleared and is_join_locked = true -> rejected with 404
    expect(lockedAttempt.statusCode).toBe(404);

    // Privacy check: class detail and student profile MUST NOT expose real student email or password_hash
    const detailRes = await app.inject({
      method: 'GET',
      url: `/api/v1/teacher/classes/${class1Id}`,
      headers: { cookie: teacherA.cookies },
    });
    expect(detailRes.statusCode).toBe(200);
    const detailText = JSON.stringify(detailRes.json());
    expect(detailText).toContain('Ləman');
    expect(detailText).not.toContain(studentEmail);
    expect(detailText).not.toContain('passwordHash');
    expect(detailText).not.toContain('password_hash');

    const profileRes = await app.inject({
      method: 'GET',
      url: `/api/v1/teacher/students/${studentId}`,
      headers: { cookie: teacherA.cookies },
    });
    expect(profileRes.statusCode).toBe(200);
    const profileJson = profileRes.json();
    expect(profileJson.data.classMemberships).toHaveLength(2);
    expect(JSON.stringify(profileJson)).not.toContain(studentEmail);

    // Cross-teacher isolation: Teacher B gets 403 on Teacher A's class and student
    const crossClass = await app.inject({
      method: 'GET',
      url: `/api/v1/teacher/classes/${class1Id}`,
      headers: { cookie: teacherB.cookies },
    });
    expect(crossClass.statusCode).toBe(403);

    const crossStudent = await app.inject({
      method: 'GET',
      url: `/api/v1/teacher/students/${studentId}`,
      headers: { cookie: teacherB.cookies },
    });
    expect(crossStudent.statusCode).toBe(403);

    // Student gets 403 on teacher dashboard, rooms, and class detail
    for (const url of [
      '/api/v1/teacher/dashboard',
      '/api/v1/teacher/rooms',
      `/api/v1/teacher/classes/${class1Id}`,
    ]) {
      const forbidden = await app.inject({
        method: 'GET',
        url,
        headers: { cookie: studentCookies },
      });
      expect(forbidden.statusCode).toBe(403);
    }

    // Room creation with unique 6-digit PIN
    const createRoomRes = await app.inject({
      method: 'POST',
      url: '/api/v1/teacher/rooms',
      headers: { 'x-client-type': 'web', cookie: teacherA.cookies },
      payload: {
        title: 'Kəsrlər yarışı',
        classId: class1Id,
        gameMode: 'speed_race',
        gradeLevel: 6,
        topicIds: [topicId],
        questionCount: 10,
        durationSec: 600,
      },
    });
    expect(createRoomRes.statusCode).toBe(201);
    const room1 = createRoomRes.json().data;
    expect(room1.status).toBe('WAITING');
    expect(room1.roomPin).toMatch(/^[0-9]{6}$/);

    // Forced PIN collision retry test via injected pinGenerator
    let fallbackPin = String(Math.floor(100000 + Math.random() * 899999));
    if (fallbackPin === room1.roomPin) {
      fallbackPin = fallbackPin === '999991' ? '999992' : '999991';
    }
    let pinAttempts = 0;
    const room2 = await createTeacherRoom(
      db,
      teacherA.userId,
      {
        title: 'Qala müdafiəsi test',
        classId: class2Id,
        gameMode: 'tower_defense',
        gradeLevel: 6,
        topicIds: [topicId],
        questionCount: 8,
        durationSec: 480,
      },
      () => {
        pinAttempts += 1;
        return pinAttempts === 1 ? room1.roomPin : fallbackPin;
      }
    );
    expect(pinAttempts).toBe(2);
    expect(room2.roomPin).toBe(fallbackPin);

    // Cross-teacher room isolation
    const crossRoom = await app.inject({
      method: 'GET',
      url: `/api/v1/teacher/rooms/${room1.sessionId}`,
      headers: { cookie: teacherB.cookies },
    });
    expect(crossRoom.statusCode).toBe(403);

    // Invalid transition WAITING -> ACTIVE must return 409
    const badTransition = await app.inject({
      method: 'POST',
      url: `/api/v1/teacher/rooms/${room1.sessionId}/transition`,
      headers: { 'x-client-type': 'web', cookie: teacherA.cookies },
      payload: { nextStatus: 'ACTIVE' },
    });
    expect(badTransition.statusCode).toBe(409);

    // Valid transitions: WAITING -> STARTING -> ACTIVE -> PAUSED -> ACTIVE -> FINISHED
    for (const nextStatus of ['STARTING', 'ACTIVE', 'PAUSED', 'ACTIVE', 'FINISHED'] as const) {
      const tr = await app.inject({
        method: 'POST',
        url: `/api/v1/teacher/rooms/${room1.sessionId}/transition`,
        headers: { 'x-client-type': 'web', cookie: teacherA.cookies },
        payload: { nextStatus },
      });
      expect(tr.statusCode).toBe(200);
      expect(tr.json().data.status).toBe(nextStatus);
      if (nextStatus === 'FINISHED') {
        expect(tr.json().data.roomPin).toBeNull();
        expect(tr.json().data.finishedAt).toBeTruthy();
      }
    }

    // Cannot transition out of FINISHED
    const reopen = await app.inject({
      method: 'POST',
      url: `/api/v1/teacher/rooms/${room1.sessionId}/transition`,
      headers: { 'x-client-type': 'web', cookie: teacherA.cookies },
      payload: { nextStatus: 'ACTIVE' },
    });
    expect(reopen.statusCode).toBe(409);

    // Remove student from class 1 -> membership in class 2 remains intact
    const removeRes = await app.inject({
      method: 'DELETE',
      url: `/api/v1/teacher/classes/${class1Id}/students/${studentId}`,
      headers: { 'x-client-type': 'web', cookie: teacherA.cookies },
    });
    expect(removeRes.statusCode).toBe(200);
    const profileAfterRemove = await app.inject({
      method: 'GET',
      url: `/api/v1/teacher/students/${studentId}`,
      headers: { cookie: teacherA.cookies },
    });
    expect(profileAfterRemove.statusCode).toBe(200);
    expect(profileAfterRemove.json().data.classMemberships).toHaveLength(1);
    expect(profileAfterRemove.json().data.classMemberships[0].classId).toBe(class2Id);

    // Dashboard overview reflects accurate real counts
    const dashRes = await app.inject({
      method: 'GET',
      url: '/api/v1/teacher/dashboard',
      headers: { cookie: teacherA.cookies },
    });
    expect(dashRes.statusCode).toBe(200);
    const dash = dashRes.json().data;
    expect(dash.totalClasses).toBe(2);
    expect(dash.totalStudents).toBe(1);
    expect(dash.activeRoomsCount).toBe(1); // room2 is WAITING; room1 is FINISHED
    expect(dash.recentSessions.length).toBeGreaterThanOrEqual(2);
  });

  it('supports Phase 4 AI draft generation (mocked), math validation, review/edit/approve/reject, versioning, and zero answer-key leak to students', async () => {
    const teacherAEmail = `teacher-p4-a-${runId}@eduquest.test`;
    const teacherBEmail = `teacher-p4-b-${runId}@eduquest.test`;
    const studentEmail = `student-p4-${runId}@eduquest.test`;
    createdEmails.push(teacherAEmail, teacherBEmail, studentEmail);

    const mockProvider: AiQuestionProvider = {
      name: 'mock-ai',
      async generate() {
        return {
          provider: 'mock-ai',
          model: 'mock-v1',
          promptVersion: 'test',
          durationMs: 12,
          questions: [
            {
              promptAz: '2/3 + 1/6 cəmi neçədir?',
              options: [
                { id: 'A', textAz: '3/9' },
                { id: 'B', textAz: '5/6' },
                { id: 'C', textAz: '1/2' },
                { id: 'D', textAz: '4/6' },
              ],
              correctOptionId: 'B',
              explanationAz: '4/6 + 1/6 = 5/6 alınır.',
              mathExpression: '2/3 + 1/6',
              estimatedTimeSec: 45,
            },
            {
              promptAz: '5 * 5 neçədir?',
              options: [
                { id: 'A', textAz: '20' },
                { id: 'B', textAz: '25' },
              ],
              correctOptionId: 'A',
              explanationAz: 'Test səhv cavab',
              mathExpression: '5 * 5',
              estimatedTimeSec: 30,
            },
          ],
        };
      },
    };

    const p4App = await buildApp({ env, db, aiProviderOverride: mockProvider });
    try {
      const regTeacherA = await p4App.inject({
        method: 'POST',
        url: '/api/v1/auth/register/teacher',
        headers: { 'x-client-type': 'web' },
        payload: {
          fullName: 'Aynur Məmmədova',
          email: teacherAEmail,
          password: 'TeacherPassword1',
          confirmPassword: 'TeacherPassword1',
          acceptedTerms: true,
        },
      });
      const tACookies = cookieHeaderFrom(regTeacherA);

      const regTeacherB = await p4App.inject({
        method: 'POST',
        url: '/api/v1/auth/register/teacher',
        headers: { 'x-client-type': 'web' },
        payload: {
          fullName: 'Elşən Əliyev',
          email: teacherBEmail,
          password: 'TeacherPassword1',
          confirmPassword: 'TeacherPassword1',
          acceptedTerms: true,
        },
      });
      const tBCookies = cookieHeaderFrom(regTeacherB);

      // Register student via a class owned by Teacher A
      const clsRes = await p4App.inject({
        method: 'POST',
        url: '/api/v1/teacher/classes',
        headers: { 'x-client-type': 'web', cookie: tACookies },
        payload: { name: '6C Riyaziyyat', gradeLevel: 6 },
      });
      const clsCode = clsRes.json().data.permanentClassCode as string;
      createdClassCodes.push(clsCode);

      const regStudent = await p4App.inject({
        method: 'POST',
        url: '/api/v1/auth/register/student',
        headers: { 'x-client-type': 'web' },
        payload: {
          nickname: 'Nərmin',
          email: studentEmail,
          password: 'StudentPassword1',
          confirmPassword: 'StudentPassword1',
          invitationCode: clsCode,
        },
      });
      const studentCookies = cookieHeaderFrom(regStudent);

      // Unconfigured AI provider must fail honestly with 503 (never fake AI data)
      const unconfiguredRes = await app.inject({
        method: 'GET',
        url: '/api/v1/questions/filters',
        headers: { cookie: tACookies },
      });
      expect(unconfiguredRes.statusCode).toBe(200);
      const topics = unconfiguredRes.json().data.topics as {
        topicId: string;
        gradeLevel: number;
        subjectSlug: string;
      }[];
      const mathG6Topic = topics.find((t) => t.gradeLevel === 6 && t.subjectSlug === 'mathematics');
      if (!mathG6Topic) throw new Error('Expected grade 6 math topic');

      const noKeyGen = await app.inject({
        method: 'POST',
        url: '/api/v1/teacher/questions/generate',
        headers: { 'x-client-type': 'web', cookie: tACookies },
        payload: {
          gradeLevel: 6,
          subjectSlug: 'mathematics',
          topicId: mathG6Topic.topicId,
          difficulty: 2,
          count: 2,
          questionType: 'mcq',
          language: 'az',
        },
      });
      expect(noKeyGen.statusCode).toBe(503);

      // Generate drafts using mocked AI provider -> NEVER auto-approved
      const genRes = await p4App.inject({
        method: 'POST',
        url: '/api/v1/teacher/questions/generate',
        headers: { 'x-client-type': 'web', cookie: tACookies },
        payload: {
          gradeLevel: 6,
          subjectSlug: 'mathematics',
          topicId: mathG6Topic.topicId,
          difficulty: 2,
          count: 2,
          questionType: 'mcq',
          language: 'az',
        },
      });
      expect(genRes.statusCode).toBe(201);
      const drafts = genRes.json().data;
      expect(drafts).toHaveLength(2);
      expect(drafts[0].reviewStatus).toBe('pending_review');
      expect(drafts[0].validationStatus).toBe('valid');
      expect(drafts[1].validationStatus).toBe('invalid'); // caught wrong proposed answer!

      const validDraftId = drafts[0].draftId as string;
      const invalidDraftId = drafts[1].draftId as string;

      // Teacher B cannot access or approve Teacher A's private draft
      const crossDraft = await p4App.inject({
        method: 'POST',
        url: `/api/v1/teacher/questions/drafts/${validDraftId}/approve`,
        headers: { 'x-client-type': 'web', cookie: tBCookies },
        payload: { visibilityScope: 'teacher_private' },
      });
      expect(crossDraft.statusCode).toBe(403);

      // Student cannot see pending drafts or access teacher endpoints
      const studentDrafts = await p4App.inject({
        method: 'GET',
        url: '/api/v1/teacher/questions/drafts',
        headers: { cookie: studentCookies },
      });
      expect(studentDrafts.statusCode).toBe(403);

      // Edit valid draft, then approve it -> version 1 created
      const editRes = await p4App.inject({
        method: 'PATCH',
        url: `/api/v1/teacher/questions/drafts/${validDraftId}`,
        headers: { 'x-client-type': 'web', cookie: tACookies },
        payload: {
          draftPayload: { promptAz: '2/3 və 1/6 kəsrlərinin cəmini tapın.' },
        },
      });
      expect(editRes.statusCode).toBe(200);

      const approveRes = await p4App.inject({
        method: 'POST',
        url: `/api/v1/teacher/questions/drafts/${validDraftId}/approve`,
        headers: { 'x-client-type': 'web', cookie: tACookies },
        payload: { visibilityScope: 'teacher_private' },
      });
      expect(approveRes.statusCode).toBe(200);
      const approvedQuestionId = approveRes.json().data.questionId as string;

      // Reject invalid draft
      const rejectRes = await p4App.inject({
        method: 'POST',
        url: `/api/v1/teacher/questions/drafts/${invalidDraftId}/reject`,
        headers: { 'x-client-type': 'web', cookie: tACookies },
        payload: { reason: 'Təklif olunan cavab riyazi cəhətdən səhvdir.' },
      });
      expect(rejectRes.statusCode).toBe(200);
      expect(rejectRes.json().data.reviewStatus).toBe('rejected');

      // Editing approved question increments version and preserves immutable version 1 snapshot
      const updQ = await p4App.inject({
        method: 'PATCH',
        url: `/api/v1/teacher/questions/${approvedQuestionId}`,
        headers: { 'x-client-type': 'web', cookie: tACookies },
        payload: { explanationAz: 'Ortaq məxrəc 6: 4/6 + 1/6 = 5/6.' },
      });
      expect(updQ.statusCode).toBe(200);
      expect(updQ.json().data.version).toBe(2);

      const versionsRes = await db.query<{ cnt: string }>(
        `SELECT COUNT(*)::text AS cnt FROM question_versions WHERE question_id = $1`,
        [approvedQuestionId]
      );
      expect(Number(versionsRes.rows[0]?.cnt)).toBe(2);

      // Student API returns approved questions WITHOUT answer key or explanation
      const studentQRes = await p4App.inject({
        method: 'GET',
        url: '/api/v1/student/questions?grade=6&subject=mathematics',
        headers: { cookie: studentCookies },
      });
      expect(studentQRes.statusCode).toBe(200);
      const bodyStr = JSON.stringify(studentQRes.json());
      expect(bodyStr).not.toContain('answerKeyPayload');
      expect(bodyStr).not.toContain('correctOptionId');
      expect(bodyStr).not.toContain('explanationAz');
      expect(bodyStr).not.toContain('5 * 5'); // rejected draft never appears

      // Server-side answer check verifies right and wrong answers accurately
      const rightCheck = await p4App.inject({
        method: 'POST',
        url: `/api/v1/student/questions/${approvedQuestionId}/check`,
        headers: { 'x-client-type': 'web', cookie: studentCookies },
        payload: { submittedOptionId: 'B' },
      });
      expect(rightCheck.statusCode).toBe(200);
      expect(rightCheck.json().data.isCorrect).toBe(true);

      const wrongCheck = await p4App.inject({
        method: 'POST',
        url: `/api/v1/student/questions/${approvedQuestionId}/check`,
        headers: { 'x-client-type': 'web', cookie: studentCookies },
        payload: { submittedOptionId: 'A' },
      });
      expect(wrongCheck.statusCode).toBe(200);
      expect(wrongCheck.json().data.isCorrect).toBe(false);

      // Clean up Phase 4 test records created by teacherA before afterAll deletes users
      await db.query(
        `DELETE FROM question_reviews WHERE reviewer_user_id IN (SELECT user_id FROM users WHERE lower(email) = ANY($1::text[]))`,
        [[teacherAEmail, teacherBEmail]]
      );
      await db.query(`DELETE FROM questions WHERE question_id = $1`, [approvedQuestionId]);
      await db.query(`DELETE FROM ai_question_drafts WHERE draft_id = ANY($1::uuid[])`, [
        [validDraftId, invalidDraftId],
      ]);
    } finally {
      await p4App.close();
    }
  });

  it('runs Phase 5 single-player game engine: Speed Race, Mistake Bank, Boss Battle, Tower Defense, idempotency, abandonment & security', async () => {
    const teacherEmail = `teacher-p5-${runId}@eduquest.test`;
    const studentAEmail = `student-p5-a-${runId}@eduquest.test`;
    const studentBEmail = `student-p5-b-${runId}@eduquest.test`;
    createdEmails.push(teacherEmail, studentAEmail, studentBEmail);

    const regTeacher = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register/teacher',
      headers: { 'x-client-type': 'web' },
      payload: {
        fullName: 'Səməd Vəliyev',
        email: teacherEmail,
        password: 'TeacherPassword1',
        confirmPassword: 'TeacherPassword1',
        acceptedTerms: true,
      },
    });
    const tCookies = cookieHeaderFrom(regTeacher);

    const clsRes = await app.inject({
      method: 'POST',
      url: '/api/v1/teacher/classes',
      headers: { 'x-client-type': 'web', cookie: tCookies },
      payload: { name: '6D Riyaziyyat', gradeLevel: 6 },
    });
    const clsCode = clsRes.json().data.permanentClassCode as string;
    createdClassCodes.push(clsCode);

    const registerStudent = async (email: string, nickname: string) => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/register/student',
        headers: { 'x-client-type': 'web' },
        payload: {
          nickname,
          email,
          password: 'StudentPassword1',
          confirmPassword: 'StudentPassword1',
          invitationCode: clsCode,
        },
      });
      expect(res.statusCode).toBe(201);
      return cookieHeaderFrom(res);
    };

    const sACookies = await registerStudent(studentAEmail, 'Tural');
    const sBCookies = await registerStudent(studentBEmail, 'Fidan');

    // 1. Game catalog returns all 4 single-player games
    const catRes = await app.inject({
      method: 'GET',
      url: '/api/v1/student/games',
      headers: { cookie: sACookies },
    });
    expect(catRes.statusCode).toBe(200);
    expect(catRes.json().data.map((g: { gameType: string }) => g.gameType)).toEqual([
      'speed_race',
      'mistake_bank',
      'boss_battle',
      'tower_defense',
    ]);

    // 2. Start Speed Race (3 questions) — zero answer keys exposed
    const srStart = await app.inject({
      method: 'POST',
      url: '/api/v1/student/games/speed_race/sessions',
      headers: { 'x-client-type': 'web', cookie: sACookies },
      payload: { questionCount: 3, gradeLevel: 6 },
    });
    expect(srStart.statusCode).toBe(201);
    const srSession = srStart.json().data;
    expect(srSession.questions).toHaveLength(3);
    const srText = JSON.stringify(srSession);
    expect(srText).not.toContain('correctOptionId');
    expect(srText).not.toContain('answerKeyPayload');

    // Cross-student isolation: Student B gets 403 on Student A's session
    const crossGet = await app.inject({
      method: 'GET',
      url: `/api/v1/student/games/sessions/${srSession.sessionId}`,
      headers: { cookie: sBCookies },
    });
    expect(crossGet.statusCode).toBe(403);

    // Unrelated question rejected with 400
    const badQ = await app.inject({
      method: 'POST',
      url: `/api/v1/student/games/sessions/${srSession.sessionId}/answers`,
      headers: { 'x-client-type': 'web', cookie: sACookies },
      payload: { questionId: '00000000-0000-4000-8000-000000009999', submittedOptionId: 'A' },
    });
    expect(badQ.statusCode).toBe(400);

    // Submit a wrong answer to first question -> creates Mistake Bank entry & idempotency check
    const firstQId = srSession.questions[0].questionId as string;
    const wrongAns = await app.inject({
      method: 'POST',
      url: `/api/v1/student/games/sessions/${srSession.sessionId}/answers`,
      headers: { 'x-client-type': 'web', cookie: sACookies },
      payload: { questionId: firstQId, submittedOptionId: 'WRONG_OPTION', elapsedMs: 5000 },
    });
    expect(wrongAns.statusCode).toBe(200);
    expect(wrongAns.json().data.isCorrect).toBe(false);

    // Idempotent duplicate submission returns alreadyAnswered: true
    const dupAns = await app.inject({
      method: 'POST',
      url: `/api/v1/student/games/sessions/${srSession.sessionId}/answers`,
      headers: { 'x-client-type': 'web', cookie: sACookies },
      payload: { questionId: firstQId, submittedOptionId: 'WRONG_OPTION', elapsedMs: 1000 },
    });
    expect(dupAns.statusCode).toBe(200);
    expect(dupAns.json().data.alreadyAnswered).toBe(true);

    // Complete Speed Race via remaining answers
    for (let i = 1; i < srSession.questions.length; i++) {
      const ansRes = await app.inject({
        method: 'POST',
        url: `/api/v1/student/games/sessions/${srSession.sessionId}/answers`,
        headers: { 'x-client-type': 'web', cookie: sACookies },
        payload: {
          questionId: srSession.questions[i].questionId,
          submittedOptionId: 'B',
          submittedNumeric: 50,
          elapsedMs: 3000,
        },
      });
      expect(ansRes.statusCode).toBe(200);
    }

    // Calling complete again is idempotent (no duplicate XP/coins)
    const walletBefore = await app.inject({
      method: 'GET',
      url: '/api/v1/student/dashboard',
      headers: { cookie: sACookies },
    });
    const xpBefore = walletBefore.json().data.wallet.totalXp as number;
    expect(xpBefore).toBeGreaterThan(0);

    await app.inject({
      method: 'POST',
      url: `/api/v1/student/games/sessions/${srSession.sessionId}/complete`,
      headers: { 'x-client-type': 'web', cookie: sACookies },
    });
    const walletAfter = await app.inject({
      method: 'GET',
      url: '/api/v1/student/dashboard',
      headers: { cookie: sACookies },
    });
    expect(walletAfter.json().data.wallet.totalXp).toBe(xpBefore);

    // Mistake Bank contains the missed question
    const mistakesRes = await app.inject({
      method: 'GET',
      url: '/api/v1/student/mistakes',
      headers: { cookie: sACookies },
    });
    expect(mistakesRes.statusCode).toBe(200);
    expect(mistakesRes.json().data.totalMistakes).toBeGreaterThanOrEqual(1);

    // 3. Abandoned session receives NO completion rewards and cannot be completed
    const abStart = await app.inject({
      method: 'POST',
      url: '/api/v1/student/games/boss_battle/sessions',
      headers: { 'x-client-type': 'web', cookie: sACookies },
      payload: { questionCount: 3 },
    });
    const abSessionId = abStart.json().data.sessionId as string;
    const abRes = await app.inject({
      method: 'POST',
      url: `/api/v1/student/games/sessions/${abSessionId}/abandon`,
      headers: { 'x-client-type': 'web', cookie: sACookies },
    });
    expect(abRes.statusCode).toBe(200);

    const abComplete = await app.inject({
      method: 'POST',
      url: `/api/v1/student/games/sessions/${abSessionId}/complete`,
      headers: { 'x-client-type': 'web', cookie: sACookies },
    });
    expect(abComplete.statusCode).toBe(409);

    // 4. Tower Defense starts with castleHp=100, currentWave=1
    const tdStart = await app.inject({
      method: 'POST',
      url: '/api/v1/student/games/tower_defense/sessions',
      headers: { 'x-client-type': 'web', cookie: sACookies },
      payload: { questionCount: 4 },
    });
    expect(tdStart.statusCode).toBe(201);
    expect(tdStart.json().data.gameState.castleHp).toBe(100);
    expect(tdStart.json().data.gameState.currentWave).toBe(1);

    // 5. Mistake Bank session prioritizes missed question
    const mbStart = await app.inject({
      method: 'POST',
      url: '/api/v1/student/games/mistake_bank/sessions',
      headers: { 'x-client-type': 'web', cookie: sACookies },
      payload: { questionCount: 3 },
    });
    expect(mbStart.statusCode).toBe(201);
    expect(mbStart.json().data.questions[0].questionId).toBe(firstQId);
  });
});
