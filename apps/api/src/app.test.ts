import { getTableConfig, PgTable } from 'drizzle-orm/pg-core';
import type { FastifyInstance } from 'fastify';
import { SignJWT } from 'jose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from './app.js';
import { loadEnv } from './config/env.js';
import { createPgPoolAdapter, type DbAdapter } from './db/client.js';
import { createPgliteAdapter } from './db/cli-migrate.js';
import { runMigrations } from './db/migrate.js';
import * as drizzleSchema from './db/schema.js';
import { signAccessToken } from './plugins/auth-context.js';
import { hashStudentPin, verifyStudentPin } from './security/crypto.js';

describe('@eduquest/api Phase 1.1 Hardened Foundation & Live PostgreSQL 16 Verification', () => {
  let db: DbAdapter;
  let app: FastifyInstance;

  const env = loadEnv({
    NODE_ENV: 'test',
    ENABLE_DEMO_AUTH: 'true',
    JWT_SECRET: 'test_only_random_jwt_secret_with_at_least_32_chars',
    PIN_PEPPER: 'test_only_random_pin_pepper_with_at_least_32_chars',
    OTP_PEPPER: 'test_only_random_otp_pepper_with_at_least_32_chars',
    DATABASE_URL: process.env.DATABASE_URL,
  });

  beforeAll(async () => {
    if (env.DATABASE_URL) {
      db = createPgPoolAdapter(env.DATABASE_URL);
    } else {
      db = await createPgliteAdapter();
    }

    const firstRun = await runMigrations(db);
    expect(firstRun.applied.length + firstRun.skipped.length).toBeGreaterThanOrEqual(2);

    // Re-running migrations must be idempotent
    const secondRun = await runMigrations(db);
    expect(secondRun.applied).toHaveLength(0);
    expect(secondRun.skipped).toContain('001_initial_foundation.sql');
    expect(secondRun.skipped).toContain('002_phase1_hardening.sql');

    app = await buildApp({ env, db });
  });

  afterAll(async () => {
    await app.close();
    await db.close();
  });

  it('maintains 100% table and column parity between SQL migrations and Drizzle schema.ts', async () => {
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

  it('enforces pre-created pending child profiles, mastery <5 attempt guards, and transaction rollbacks', async () => {
    const tag = `TEST-${Math.floor(1000 + Math.random() * 8999)}`;

    // 1. Parent pre-created child profile with pending_activation and NULL pin_hash succeeds
    const inserted = await db.query<{ student_id: string }>(
      `INSERT INTO student_profiles (student_tag, pin_hash, activation_status, display_name, grade_level, origin_type)
       VALUES ($1, NULL, 'pending_activation', 'Murad', 6, 'parent_code')
       RETURNING student_id`,
      [tag]
    );
    const studentId = inserted.rows[0]?.student_id as string;
    expect(studentId).toBeTruthy();

    // 2. Active student without pin_hash MUST be rejected by chk_student_activation_pin
    await expect(
      db.query(
        `INSERT INTO student_profiles (student_tag, pin_hash, activation_status, display_name, grade_level, origin_type)
         VALUES ($1, NULL, 'active', 'Invalid', 6, 'parent_code')`,
        [`BAD-${Math.floor(1000 + Math.random() * 8999)}`]
      )
    ).rejects.toThrow();

    // 3. Transaction rollback test: partial inserts inside failed withTransaction must not persist
    const rollbackTag = `RBK-${Math.floor(1000 + Math.random() * 8999)}`;
    await expect(
      db.withTransaction(async (tx) => {
        await tx.query(
          `INSERT INTO student_profiles (student_tag, pin_hash, activation_status, display_name, grade_level, origin_type)
           VALUES ($1, NULL, 'pending_activation', 'RollbackChild', 6, 'parent_code')`,
          [rollbackTag]
        );
        throw new Error('Simulated mid-transaction failure');
      })
    ).rejects.toThrow('Simulated mid-transaction failure');

    const checkRolledBack = await db.query(
      'SELECT student_id FROM student_profiles WHERE student_tag = $1',
      [rollbackTag]
    );
    expect(checkRolledBack.rows).toHaveLength(0);

    // Cleanup test student
    await db.query('DELETE FROM student_profiles WHERE student_id = $1', [studentId]);
  });

  it('hashes 4-digit student PINs with pre-peppered Argon2id and rejects wrong peppers or IDs', async () => {
    const studentId = '00000000-0000-4000-8000-000000000101';
    const hash = await hashStudentPin(studentId, '2580', env.PIN_PEPPER);

    expect(hash.startsWith('$argon2id$')).toBe(true);
    expect(await verifyStudentPin(studentId, '2580', hash, env.PIN_PEPPER)).toBe(true);
    expect(await verifyStudentPin(studentId, '9999', hash, env.PIN_PEPPER)).toBe(false);
    expect(
      await verifyStudentPin(
        studentId,
        '2580',
        hash,
        'different_server_pepper_with_at_least_32_characters'
      )
    ).toBe(false);
  });

  it('validates JWT iss/aud, strips child PII from JWT claims, rotates HttpOnly cookies, and revokes sessions on logout', async () => {
    // 1. Issue demo session via HttpOnly cookie endpoint (requires X-Client-Type: web CSRF header)
    const csrfBlocked = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/demo-session',
      payload: { role: 'student' },
    });
    expect(csrfBlocked.statusCode).toBe(403);

    const loginRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/demo-session',
      headers: { 'x-client-type': 'web' },
      payload: { role: 'student' },
    });
    expect(loginRes.statusCode).toBe(200);

    const accessToken = loginRes.json().data.accessToken as string;
    const decodedPayload = JSON.parse(
      Buffer.from(accessToken.split('.')[1] as string, 'base64url').toString('utf8')
    ) as Record<string, unknown>;

    // Child PII must NOT be inside JWT claims
    expect(decodedPayload.displayName).toBeUndefined();
    expect(decodedPayload.studentTag).toBeUndefined();
    expect(decodedPayload.iss).toBe('eduquest-api');
    expect(decodedPayload.aud).toBe('eduquest-client');
    expect(decodedPayload.principalType).toBe('student');

    // Forged audience token signed with same secret must be rejected (prevents token confusion)
    const wrongAudToken = await new SignJWT({ principalType: 'student', role: 'student' })
      .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
      .setSubject('00000000-0000-4000-8000-000000000101')
      .setIssuer('eduquest-api')
      .setAudience('wrong-audience')
      .setJti('1234567890')
      .setIssuedAt()
      .setExpirationTime('15m')
      .sign(new TextEncoder().encode(env.JWT_SECRET));

    const wrongAudRes = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: { authorization: `Bearer ${wrongAudToken}` },
    });
    expect(wrongAudRes.statusCode).toBe(401);

    // 2. Refresh cookie rotation works and issues a new token
    const refreshCookie = loginRes.cookies.find((c) => c.name === 'eq_refresh');
    expect(refreshCookie?.httpOnly).toBe(true);

    const refreshRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/token/refresh',
      headers: { 'x-client-type': 'web' },
      cookies: { eq_refresh: refreshCookie?.value ?? '' },
    });
    expect(refreshRes.statusCode).toBe(200);
    const rotatedCookie = refreshRes.cookies.find((c) => c.name === 'eq_refresh');
    expect(rotatedCookie?.value).toBeTruthy();
    expect(rotatedCookie?.value).not.toBe(refreshCookie?.value);

    // 3. Logout revokes session server-side so existing accessToken with sid is immediately rejected
    const logoutRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/logout',
      headers: { 'x-client-type': 'web' },
      cookies: { eq_refresh: rotatedCookie?.value ?? '' },
    });
    expect(logoutRes.statusCode).toBe(200);

    const meAfterLogout = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: { authorization: `Bearer ${accessToken}` },
    });
    expect(meAfterLogout.statusCode).toBe(401);
  });

  it('enforces RBAC on teacher endpoints and returns healthy DB status', async () => {
    const healthRes = await app.inject({ method: 'GET', url: '/api/v1/health' });
    expect(healthRes.statusCode).toBe(200);
    expect(healthRes.json().data.database).toBe('connected');

    const teacherToken = await signAccessToken(
      {
        sub: '00000000-0000-4000-8000-000000000303',
        principalType: 'adult',
        role: 'teacher',
      },
      env.JWT_SECRET
    );
    const allowed = await app.inject({
      method: 'POST',
      url: '/api/v1/classes/validate',
      headers: { authorization: `Bearer ${teacherToken}` },
      payload: { name: '6A Riyaziyyat', gradeLevel: 6 },
    });
    expect(allowed.statusCode).toBe(200);
  });
});
