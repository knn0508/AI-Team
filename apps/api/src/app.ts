import {
  adultOtpRequestSchema,
  createClassSchema,
  demoSessionRequestSchema,
  PARENT_SIX_DIGIT_CODE_REGEX,
  studentEnrollClassSchema,
  studentJoinByCodeSchema,
  studentLoginSchema,
  type ApiSuccessResponse,
  type AuthenticatedSession,
  type HealthStatusDto,
  type UserRole,
} from '@eduquest/shared';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyInstance } from 'fastify';
import type { LoadedAppEnv } from './config/env.js';
import type { DbAdapter } from './db/client.js';
import { AppError } from './errors/app-error.js';
import {
  assertCsrfHeaders,
  clearRefreshCookie,
  REFRESH_COOKIE_NAME,
  requireAuth,
  requireRoles,
  setRefreshCookie,
  signAccessToken,
} from './plugins/auth-context.js';
import { registerErrorHandler } from './plugins/error-handler.js';
import { generateOpaqueRefreshToken, hashRefreshToken } from './security/crypto.js';

export interface BuildAppOptions {
  env: LoadedAppEnv;
  db: DbAdapter;
}

const DEMO_PROFILES: Record<
  UserRole,
  {
    sub: string;
    principalType: 'adult' | 'student';
    displayName: string;
    gradeLevel?: number;
    studentTag?: string;
  }
> = {
  student: {
    sub: '00000000-0000-4000-8000-000000000101',
    principalType: 'student',
    displayName: 'Aylin M.',
    gradeLevel: 6,
    studentTag: 'QARTAL-4821',
  },
  parent: {
    sub: '00000000-0000-4000-8000-000000000202',
    principalType: 'adult',
    displayName: 'Leyla Məmmədova',
  },
  teacher: {
    sub: '00000000-0000-4000-8000-000000000303',
    principalType: 'adult',
    displayName: 'Rəşad Hüseynov',
  },
  admin: {
    sub: '00000000-0000-4000-8000-000000000404',
    principalType: 'adult',
    displayName: 'Sistem Administratoru',
  },
};

export async function buildApp({ env, db }: BuildAppOptions): Promise<FastifyInstance> {
  const isProd = env.NODE_ENV === 'production';

  const app = Fastify({
    logger: {
      level: env.LOG_LEVEL,
      redact: [
        'req.headers.authorization',
        'req.headers.cookie',
        'res.headers["set-cookie"]',
        'req.body.pin',
        'req.body.otp',
        'req.body.joinCode',
        'req.body.classCode',
        'req.body.contact',
        'req.body.refreshToken',
      ],
    },
  });

  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
  });

  await app.register(cors, {
    origin: env.CORS_ORIGINS,
    credentials: true,
  });

  await app.register(cookie);

  await app.register(rateLimit, {
    global: false,
    max: 60,
    timeWindow: '1 minute',
  });

  registerErrorHandler(app);

  // 1. Health-Check Endpoint
  app.get('/api/v1/health', async (_request, reply) => {
    const dbReachable = await db.ping();
    const health: HealthStatusDto = {
      service: 'eduquest-api',
      status: dbReachable ? 'healthy' : 'degraded',
      version: '0.1.1',
      timestamp: new Date().toISOString(),
      database: dbReachable ? 'connected' : 'disconnected',
      environment: env.NODE_ENV,
    };

    const response: ApiSuccessResponse<HealthStatusDto> = {
      ok: true,
      data: health,
    };
    return reply.status(200).send(response);
  });

  // 2. Rate-Limited Auth Foundation Endpoints
  app.post(
    '/api/v1/auth/otp/request',
    { config: { rateLimit: { max: 5, timeWindow: '10 minutes' } } },
    async (request) => {
      const parsed = adultOtpRequestSchema.parse(request.body);
      return {
        ok: true,
        data: {
          channel: parsed.contact.startsWith('+994') ? 'sms_az' : 'email',
          expiresInSec: 300,
          messageAz: 'Təsdiq kodu göndərildi (Faza 1 təməl rejimi).',
        },
      };
    }
  );

  app.post(
    '/api/v1/auth/student/join-by-code',
    { config: { rateLimit: { max: 10, timeWindow: '15 minutes' } } },
    async (request) => {
      const parsed = studentJoinByCodeSchema.parse(request.body);
      const codeKind = PARENT_SIX_DIGIT_CODE_REGEX.test(parsed.joinCode)
        ? 'parent_six_digit_code'
        : 'permanent_class_code';
      return {
        ok: true,
        data: {
          codeKind,
          displayName: parsed.displayName,
          messageAz: 'Şagird aktivləşdirmə sorğusu doğrulandı (Faza 2-də bazaya yazılacaq).',
        },
      };
    }
  );

  app.post(
    '/api/v1/auth/student/login',
    { config: { rateLimit: { max: 5, timeWindow: '15 minutes' } } },
    async (request) => {
      const parsed = studentLoginSchema.parse(request.body);
      return {
        ok: true,
        data: {
          studentTag: parsed.studentTag,
          messageAz: 'Şagird giriş sorğusu doğrulandı.',
        },
      };
    }
  );

  // Authenticated existing-student class enrollment (prevents duplicate student accounts)
  app.post(
    '/api/v1/students/me/enroll',
    { preHandler: requireRoles(env.JWT_SECRET, ['student']) },
    async (request) => {
      const parsed = studentEnrollClassSchema.parse(request.body);
      return {
        ok: true,
        data: {
          studentId: request.authActor?.sub,
          classCode: parsed.classCode,
          messageAz: 'Mövcud şagird hesabı yeni sinif kodu üçün doğrulandı.',
        },
      };
    }
  );

  // Strictly gated Dev/Test preview session issuer (requires explicit ENABLE_DEMO_AUTH=true & non-prod)
  app.post('/api/v1/auth/demo-session', async (request, reply) => {
    if (isProd || !env.ENABLE_DEMO_AUTH) {
      throw new AppError(
        'ERR_FORBIDDEN',
        403,
        'Demo sessiya rejimi deaktivdir (ENABLE_DEMO_AUTH=true tələb olunur).'
      );
    }
    assertCsrfHeaders(request, env.CORS_ORIGINS);
    const { role } = demoSessionRequestSchema.parse(request.body);
    const preset = DEMO_PROFILES[role];

    const rawRefresh = generateOpaqueRefreshToken();
    const refreshHash = hashRefreshToken(rawRefresh);
    const expiresAt = new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString();

    const inserted = await db.query<{ session_id: string }>(
      `INSERT INTO auth_sessions (principal_type, principal_id, role, refresh_token_hash, expires_at)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING session_id`,
      [preset.principalType, preset.sub, role, refreshHash, expiresAt]
    );
    const sessionId = inserted.rows[0]?.session_id;

    const accessToken = await signAccessToken(
      {
        sub: preset.sub,
        principalType: preset.principalType,
        role,
        sessionId,
      },
      env.JWT_SECRET,
      900
    );

    setRefreshCookie(reply, rawRefresh, isProd);

    const session: AuthenticatedSession = {
      subjectId: preset.sub,
      role,
      displayName: preset.displayName,
      gradeLevel: preset.gradeLevel,
      studentTag: preset.studentTag,
      accessToken,
    };

    const response: ApiSuccessResponse<AuthenticatedSession> = {
      ok: true,
      data: session,
    };
    return response;
  });

  // HttpOnly Cookie Refresh Rotation Endpoint (Revocable via auth_sessions)
  app.post('/api/v1/auth/token/refresh', async (request, reply) => {
    assertCsrfHeaders(request, env.CORS_ORIGINS);
    const rawRefresh = request.cookies[REFRESH_COOKIE_NAME];
    if (!rawRefresh) {
      throw new AppError('ERR_UNAUTHORIZED', 401);
    }

    const oldHash = hashRefreshToken(rawRefresh);
    const nextRawRefresh = generateOpaqueRefreshToken();
    const nextHash = hashRefreshToken(nextRawRefresh);
    const nextExpiresAt = new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString();

    const rotated = await db.withTransaction(async (tx) => {
      const found = await tx.query<{
        session_id: string;
        principal_type: 'adult' | 'student';
        principal_id: string;
        role: UserRole;
      }>(
        `SELECT session_id, principal_type, principal_id, role
         FROM auth_sessions
         WHERE refresh_token_hash = $1
           AND revoked_at IS NULL
           AND expires_at > NOW()
         FOR UPDATE`,
        [oldHash]
      );

      const row = found.rows[0];
      if (!row) {
        return null;
      }

      await tx.query(
        `UPDATE auth_sessions
         SET refresh_token_hash = $1, expires_at = $2
         WHERE session_id = $3`,
        [nextHash, nextExpiresAt, row.session_id]
      );
      return row;
    });

    if (!rotated) {
      clearRefreshCookie(reply, isProd);
      throw new AppError('ERR_UNAUTHORIZED', 401);
    }

    const accessToken = await signAccessToken(
      {
        sub: rotated.principal_id,
        principalType: rotated.principal_type,
        role: rotated.role,
        sessionId: rotated.session_id,
      },
      env.JWT_SECRET,
      900
    );

    setRefreshCookie(reply, nextRawRefresh, isProd);

    const preset = DEMO_PROFILES[rotated.role];
    const session: AuthenticatedSession = {
      subjectId: rotated.principal_id,
      role: rotated.role,
      displayName: preset.displayName,
      gradeLevel: preset.gradeLevel,
      studentTag: preset.studentTag,
      accessToken,
    };

    return { ok: true, data: session };
  });

  // Revoke Server-Side Session & Clear HttpOnly Cookie
  app.post('/api/v1/auth/logout', async (request, reply) => {
    assertCsrfHeaders(request, env.CORS_ORIGINS);
    const rawRefresh = request.cookies[REFRESH_COOKIE_NAME];
    if (rawRefresh) {
      const tokenHash = hashRefreshToken(rawRefresh);
      await db.query(
        `UPDATE auth_sessions SET revoked_at = NOW() WHERE refresh_token_hash = $1 AND revoked_at IS NULL`,
        [tokenHash]
      );
    }
    clearRefreshCookie(reply, isProd);
    return { ok: true, data: { loggedOut: true } };
  });

  // Authenticated profile check (checks active non-revoked session if sid is present)
  app.get('/api/v1/auth/me', { preHandler: requireAuth(env.JWT_SECRET) }, async (request) => {
    const actor = request.authActor;
    if (!actor) {
      throw new AppError('ERR_UNAUTHORIZED', 401);
    }
    if (actor.sid) {
      const active = await db.query<{ session_id: string }>(
        `SELECT session_id FROM auth_sessions WHERE session_id = $1 AND revoked_at IS NULL AND expires_at > NOW()`,
        [actor.sid]
      );
      if (active.rows.length === 0) {
        throw new AppError('ERR_UNAUTHORIZED', 401, 'Sessiya ləğv edilib.');
      }
    }
    return {
      ok: true,
      data: actor,
    };
  });

  // Teacher-only validated foundation endpoint
  app.post(
    '/api/v1/classes/validate',
    { preHandler: requireRoles(env.JWT_SECRET, ['teacher', 'admin']) },
    async (request) => {
      const parsed = createClassSchema.parse(request.body);
      return {
        ok: true,
        data: {
          ...parsed,
          previewCode: `RYZ-${parsed.gradeLevel}A92`,
        },
      };
    }
  );

  return app;
}
