import {
  approveDraftSchema,
  checkAnswerSchema,
  createClassSchema,
  createParentInvitationSchema,
  createRoomSchema,
  GAME_CATALOG,
  generateQuestionsSchema,
  loginSchema,
  questionFilterQuerySchema,
  registerParentSchema,
  registerStudentSchema,
  registerTeacherSchema,
  rejectDraftSchema,
  SINGLE_PLAYER_GAME_TYPES,
  startGameSessionSchema,
  studentEnrollClassSchema,
  submitGameAnswerSchema,
  transitionRoomStatusSchema,
  updateClassSchema,
  updateDraftSchema,
  updateQuestionSchema,
  validateInvitationCodeSchema,
  type ApiSuccessResponse,
  type AuthUser,
  type HealthStatusDto,
  type SinglePlayerGameType,
  type UserRole,
} from '@eduquest/shared';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { LoadedAppEnv } from './config/env.js';
import type { DbAdapter } from './db/client.js';
import { AppError } from './errors/app-error.js';
import {
  assertCsrfHeaders,
  clearAuthCookies,
  REFRESH_COOKIE_NAME,
  REFRESH_TOKEN_TTL_SEC,
  requireAuth,
  requireRoles,
  setAuthCookies,
  signAccessToken,
} from './plugins/auth-context.js';
import { registerErrorHandler } from './plugins/error-handler.js';
import { generateOpaqueRefreshToken, hashRefreshToken } from './security/crypto.js';
import {
  createParentInvitation,
  createTeacherClass,
  enrollExistingStudentByClassCode,
  getStudentSelfProfile,
  listParentChildren,
  listParentInvitations,
  listTeacherClasses,
  loadAuthUserById,
  loginWithEmailPassword,
  registerParentAccount,
  registerStudentAccount,
  registerTeacherAccount,
  revokeParentInvitation,
  validateInvitationCode,
} from './services/auth-service.js';
import {
  createTeacherRoom,
  getTeacherClassDetail,
  getTeacherDashboardOverview,
  getTeacherRoomDetail,
  getTeacherStudentProfile,
  listCurriculumTopics,
  listTeacherRooms,
  regenerateTeacherClassCode,
  removeStudentFromTeacherClass,
  revokeTeacherClassCode,
  transitionTeacherRoomStatus,
  updateTeacherClass,
} from './services/teacher-service.js';
import type { AiQuestionProvider } from './services/ai-provider.js';
import {
  approveTeacherDraft,
  archiveQuestion,
  checkStudentAnswer,
  generateQuestionDrafts,
  getQuestionBankStats,
  getQuestionFilterMetadata,
  getTeacherDraftById,
  listStudentQuestions,
  listTeacherDrafts,
  listTeacherQuestions,
  rejectTeacherDraft,
  updateApprovedQuestion,
  updateTeacherDraft,
} from './services/question-service.js';
import {
  abandonSinglePlayerSession,
  completeSinglePlayerSession,
  getSinglePlayerSession,
  getStudentDashboardSummary,
  getStudentMistakeBankOverview,
  listStudentGameResults,
  startSinglePlayerSession,
  submitSinglePlayerAnswer,
} from './services/game-engine-service.js';

export interface BuildAppOptions {
  env: LoadedAppEnv;
  db: DbAdapter;
  aiProviderOverride?: AiQuestionProvider;
}

const uuidParamSchema = z.string().uuid('Düzgün identifikator göstərilməyib.');

export async function buildApp({
  env,
  db,
  aiProviderOverride,
}: BuildAppOptions): Promise<FastifyInstance> {
  const isProd = env.NODE_ENV === 'production';

  const app = Fastify({
    logger: {
      level: env.LOG_LEVEL,
      redact: [
        'req.headers.authorization',
        'req.headers.cookie',
        'res.headers["set-cookie"]',
        'req.body.password',
        'req.body.confirmPassword',
        'req.body.invitationCode',
        'req.body.classCode',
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
      version: '0.2.0',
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

  // ---------------------------------------------------------------------------
  // 2. Authentication: Email + Password ONLY (NO OTP)
  //    Access & Refresh tokens are issued exclusively via HttpOnly cookies.
  // ---------------------------------------------------------------------------
  const authRateLimit = {
    max: env.NODE_ENV === 'test' ? 200 : 12,
    timeWindow: '15 minutes',
  };

  app.post(
    '/api/v1/auth/register/parent',
    { config: { rateLimit: authRateLimit } },
    async (request, reply) => {
      assertCsrfHeaders(request, env.CORS_ORIGINS);
      const parsed = registerParentSchema.parse(request.body);
      const bundle = await registerParentAccount(db, env, parsed);
      setAuthCookies(reply, bundle.accessToken, bundle.rawRefreshToken, isProd);
      const response: ApiSuccessResponse<{ user: AuthUser }> = {
        ok: true,
        data: { user: bundle.user },
      };
      return reply.status(201).send(response);
    }
  );

  app.post(
    '/api/v1/auth/register/teacher',
    { config: { rateLimit: authRateLimit } },
    async (request, reply) => {
      assertCsrfHeaders(request, env.CORS_ORIGINS);
      const parsed = registerTeacherSchema.parse(request.body);
      const bundle = await registerTeacherAccount(db, env, parsed);
      setAuthCookies(reply, bundle.accessToken, bundle.rawRefreshToken, isProd);
      const response: ApiSuccessResponse<{ user: AuthUser }> = {
        ok: true,
        data: { user: bundle.user },
      };
      return reply.status(201).send(response);
    }
  );

  app.post(
    '/api/v1/auth/register/student',
    { config: { rateLimit: authRateLimit } },
    async (request, reply) => {
      assertCsrfHeaders(request, env.CORS_ORIGINS);
      const parsed = registerStudentSchema.parse(request.body);
      const bundle = await registerStudentAccount(db, env, parsed);
      setAuthCookies(reply, bundle.accessToken, bundle.rawRefreshToken, isProd);
      const response: ApiSuccessResponse<{ user: AuthUser }> = {
        ok: true,
        data: { user: bundle.user },
      };
      return reply.status(201).send(response);
    }
  );

  app.post(
    '/api/v1/auth/invitations/validate',
    {
      config: { rateLimit: { max: env.NODE_ENV === 'test' ? 200 : 25, timeWindow: '15 minutes' } },
    },
    async (request) => {
      const parsed = validateInvitationCodeSchema.parse(request.body);
      const result = await validateInvitationCode(db, env, parsed.invitationCode);
      return { ok: true, data: result };
    }
  );

  app.post(
    '/api/v1/auth/login',
    { config: { rateLimit: authRateLimit } },
    async (request, reply) => {
      assertCsrfHeaders(request, env.CORS_ORIGINS);
      const parsed = loginSchema.parse(request.body);
      const bundle = await loginWithEmailPassword(db, env, parsed.email, parsed.password);
      setAuthCookies(reply, bundle.accessToken, bundle.rawRefreshToken, isProd);
      const response: ApiSuccessResponse<{ user: AuthUser }> = {
        ok: true,
        data: { user: bundle.user },
      };
      return reply.status(200).send(response);
    }
  );

  app.post('/api/v1/auth/token/refresh', async (request, reply) => {
    assertCsrfHeaders(request, env.CORS_ORIGINS);
    const rawRefresh = request.cookies[REFRESH_COOKIE_NAME];
    if (!rawRefresh) {
      throw new AppError('ERR_UNAUTHORIZED', 401);
    }

    const oldHash = hashRefreshToken(rawRefresh);
    const nextRawRefresh = generateOpaqueRefreshToken();
    const nextHash = hashRefreshToken(nextRawRefresh);
    const nextExpiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_SEC * 1000).toISOString();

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
      if (!row) return null;

      await tx.query(
        `UPDATE auth_sessions
         SET refresh_token_hash = $1, expires_at = $2
         WHERE session_id = $3`,
        [nextHash, nextExpiresAt, row.session_id]
      );

      const user = await loadAuthUserById(tx, row.principal_id);
      if (!user) return null;

      return { row, user };
    });

    if (!rotated) {
      clearAuthCookies(reply, isProd);
      throw new AppError('ERR_UNAUTHORIZED', 401);
    }

    const accessToken = await signAccessToken(
      {
        sub: rotated.row.principal_id,
        principalType: rotated.row.principal_type,
        role: rotated.row.role,
        sessionId: rotated.row.session_id,
      },
      env.JWT_SECRET
    );

    setAuthCookies(reply, accessToken, nextRawRefresh, isProd);
    return { ok: true, data: { user: rotated.user } };
  });

  app.post('/api/v1/auth/logout', async (request, reply) => {
    assertCsrfHeaders(request, env.CORS_ORIGINS);
    const rawRefresh = request.cookies[REFRESH_COOKIE_NAME];
    if (rawRefresh) {
      const tokenHash = hashRefreshToken(rawRefresh);
      await db.query(
        `UPDATE auth_sessions
         SET revoked_at = NOW()
         WHERE refresh_token_hash = $1 AND revoked_at IS NULL`,
        [tokenHash]
      );
    }
    clearAuthCookies(reply, isProd);
    return { ok: true, data: { loggedOut: true } };
  });

  app.get('/api/v1/auth/me', { preHandler: requireAuth(env.JWT_SECRET, db) }, async (request) => {
    const actor = request.authActor;
    if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);

    const user = await loadAuthUserById(db, actor.sub);
    if (!user) {
      throw new AppError('ERR_UNAUTHORIZED', 401);
    }
    return { ok: true, data: { user } };
  });

  // ---------------------------------------------------------------------------
  // 3. Parent Invitation & Children Endpoints (Strict Role + Owner Scoping)
  // ---------------------------------------------------------------------------
  app.post(
    '/api/v1/parent/invitations',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['parent']) },
    async (request, reply) => {
      assertCsrfHeaders(request, env.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);

      const parsed = createParentInvitationSchema.parse(request.body);
      const created = await createParentInvitation(
        db,
        env,
        actor.sub,
        parsed.intendedGrade,
        parsed.labelHint
      );
      return reply.status(201).send({ ok: true, data: created });
    }
  );

  app.get(
    '/api/v1/parent/invitations',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['parent']) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const items = await listParentInvitations(db, actor.sub);
      return { ok: true, data: items };
    }
  );

  app.post(
    '/api/v1/parent/invitations/:inviteId/revoke',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['parent']) },
    async (request) => {
      assertCsrfHeaders(request, env.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const { inviteId } = z.object({ inviteId: uuidParamSchema }).parse(request.params);
      await revokeParentInvitation(db, actor.sub, inviteId);
      return { ok: true, data: { revoked: true } };
    }
  );

  app.get(
    '/api/v1/parent/children',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['parent']) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const children = await listParentChildren(db, actor.sub);
      return { ok: true, data: children };
    }
  );

  // ---------------------------------------------------------------------------
  // 4. Curriculum & Teacher Classroom / Room Lifecycle Management (Phase 3)
  // ---------------------------------------------------------------------------
  app.get(
    '/api/v1/curriculum/topics',
    { preHandler: requireAuth(env.JWT_SECRET, db) },
    async (request) => {
      const { grade } = z
        .object({ grade: z.coerce.number().int().min(5).max(11).optional() })
        .parse(request.query);
      const topics = await listCurriculumTopics(db, grade);
      return { ok: true, data: topics };
    }
  );

  app.get(
    '/api/v1/teacher/dashboard',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['teacher', 'admin']) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const overview = await getTeacherDashboardOverview(db, actor.sub);
      return { ok: true, data: overview };
    }
  );

  app.get(
    '/api/v1/teacher/classes',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['teacher', 'admin']) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const classes = await listTeacherClasses(db, actor.sub);
      return { ok: true, data: classes };
    }
  );

  app.post(
    '/api/v1/teacher/classes',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['teacher', 'admin']) },
    async (request, reply) => {
      assertCsrfHeaders(request, env.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const parsed = createClassSchema.parse(request.body);
      const created = await createTeacherClass(db, env, actor.sub, parsed.name, parsed.gradeLevel);
      return reply.status(201).send({ ok: true, data: created });
    }
  );

  app.get(
    '/api/v1/teacher/classes/:classId',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['teacher', 'admin']) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const { classId } = z.object({ classId: uuidParamSchema }).parse(request.params);
      const detail = await getTeacherClassDetail(db, actor.sub, classId);
      return { ok: true, data: detail };
    }
  );

  app.patch(
    '/api/v1/teacher/classes/:classId',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['teacher', 'admin']) },
    async (request) => {
      assertCsrfHeaders(request, env.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const { classId } = z.object({ classId: uuidParamSchema }).parse(request.params);
      const parsed = updateClassSchema.parse(request.body);
      const updated = await updateTeacherClass(db, actor.sub, classId, parsed);
      return { ok: true, data: updated };
    }
  );

  app.post(
    '/api/v1/teacher/classes/:classId/code/regenerate',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['teacher', 'admin']) },
    async (request) => {
      assertCsrfHeaders(request, env.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const { classId } = z.object({ classId: uuidParamSchema }).parse(request.params);
      const updated = await regenerateTeacherClassCode(db, env, actor.sub, classId);
      return { ok: true, data: updated };
    }
  );

  app.post(
    '/api/v1/teacher/classes/:classId/code/revoke',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['teacher', 'admin']) },
    async (request) => {
      assertCsrfHeaders(request, env.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const { classId } = z.object({ classId: uuidParamSchema }).parse(request.params);
      const updated = await revokeTeacherClassCode(db, actor.sub, classId);
      return { ok: true, data: updated };
    }
  );

  app.delete(
    '/api/v1/teacher/classes/:classId/students/:studentId',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['teacher', 'admin']) },
    async (request) => {
      assertCsrfHeaders(request, env.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const { classId, studentId } = z
        .object({ classId: uuidParamSchema, studentId: uuidParamSchema })
        .parse(request.params);
      await removeStudentFromTeacherClass(db, actor.sub, classId, studentId);
      return { ok: true, data: { removed: true } };
    }
  );

  app.get(
    '/api/v1/teacher/students/:studentId',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['teacher', 'admin']) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const { studentId } = z.object({ studentId: uuidParamSchema }).parse(request.params);
      const profile = await getTeacherStudentProfile(db, actor.sub, studentId);
      return { ok: true, data: profile };
    }
  );

  app.get(
    '/api/v1/teacher/rooms',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['teacher', 'admin']) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const rooms = await listTeacherRooms(db, actor.sub);
      return { ok: true, data: rooms };
    }
  );

  app.post(
    '/api/v1/teacher/rooms',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['teacher', 'admin']) },
    async (request, reply) => {
      assertCsrfHeaders(request, env.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const parsed = createRoomSchema.parse(request.body);
      const created = await createTeacherRoom(db, actor.sub, parsed);
      return reply.status(201).send({ ok: true, data: created });
    }
  );

  app.get(
    '/api/v1/teacher/rooms/:roomId',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['teacher', 'admin']) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const { roomId } = z.object({ roomId: uuidParamSchema }).parse(request.params);
      const detail = await getTeacherRoomDetail(db, actor.sub, roomId);
      return { ok: true, data: detail };
    }
  );

  app.post(
    '/api/v1/teacher/rooms/:roomId/transition',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['teacher', 'admin']) },
    async (request) => {
      assertCsrfHeaders(request, env.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const { roomId } = z.object({ roomId: uuidParamSchema }).parse(request.params);
      const { nextStatus } = transitionRoomStatusSchema.parse(request.body);
      const updated = await transitionTeacherRoomStatus(db, actor.sub, roomId, nextStatus);
      return { ok: true, data: updated };
    }
  );

  // ---------------------------------------------------------------------------
  // 5. Student Self-Only Profile & Additional Class Enrollment
  // ---------------------------------------------------------------------------
  app.get(
    '/api/v1/student/profile',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['student']) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const profile = await getStudentSelfProfile(db, actor.sub);
      return { ok: true, data: profile };
    }
  );

  app.post(
    '/api/v1/student/enroll',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['student']) },
    async (request) => {
      assertCsrfHeaders(request, env.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const parsed = studentEnrollClassSchema.parse(request.body);
      const profile = await enrollExistingStudentByClassCode(db, env, actor.sub, parsed.classCode);
      return { ok: true, data: profile };
    }
  );

  // ---------------------------------------------------------------------------
  // 6. Phase 4: Question Engine, Curriculum Bank & AI Question Generation
  //    (Multiplayer remains deferred to Phase 6)
  // ---------------------------------------------------------------------------
  app.get(
    '/api/v1/questions/filters',
    { preHandler: requireAuth(env.JWT_SECRET, db) },
    async () => {
      const metadata = await getQuestionFilterMetadata(db);
      return { ok: true, data: metadata };
    }
  );

  app.get(
    '/api/v1/teacher/questions/stats',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['teacher', 'admin']) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const stats = await getQuestionBankStats(db, actor.sub, actor.role === 'admin');
      return { ok: true, data: stats };
    }
  );

  app.post(
    '/api/v1/teacher/questions/generate',
    {
      preHandler: requireRoles(env.JWT_SECRET, db, ['teacher', 'admin']),
      config: {
        rateLimit: { max: env.NODE_ENV === 'test' ? 100 : 10, timeWindow: '15 minutes' },
      },
    },
    async (request, reply) => {
      assertCsrfHeaders(request, env.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const parsed = generateQuestionsSchema.parse(request.body);
      const drafts = await generateQuestionDrafts(db, env, actor.sub, parsed, aiProviderOverride);
      return reply.status(201).send({ ok: true, data: drafts });
    }
  );

  app.get(
    '/api/v1/teacher/questions/drafts',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['teacher', 'admin']) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const { status } = z.object({ status: z.string().max(32).optional() }).parse(request.query);
      const drafts = await listTeacherDrafts(db, actor.sub, actor.role === 'admin', status);
      return { ok: true, data: drafts };
    }
  );

  app.get(
    '/api/v1/teacher/questions/drafts/:draftId',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['teacher', 'admin']) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const { draftId } = z.object({ draftId: uuidParamSchema }).parse(request.params);
      const draft = await getTeacherDraftById(db, actor.sub, actor.role === 'admin', draftId);
      return { ok: true, data: draft };
    }
  );

  app.patch(
    '/api/v1/teacher/questions/drafts/:draftId',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['teacher', 'admin']) },
    async (request) => {
      assertCsrfHeaders(request, env.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const { draftId } = z.object({ draftId: uuidParamSchema }).parse(request.params);
      const parsed = updateDraftSchema.parse(request.body);
      const updated = await updateTeacherDraft(
        db,
        actor.sub,
        actor.role === 'admin',
        draftId,
        parsed
      );
      return { ok: true, data: updated };
    }
  );

  app.post(
    '/api/v1/teacher/questions/drafts/:draftId/approve',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['teacher', 'admin']) },
    async (request) => {
      assertCsrfHeaders(request, env.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const { draftId } = z.object({ draftId: uuidParamSchema }).parse(request.params);
      const parsed = approveDraftSchema.parse(request.body ?? {});
      const approved = await approveTeacherDraft(
        db,
        actor.sub,
        actor.role === 'admin',
        draftId,
        parsed
      );
      return { ok: true, data: approved };
    }
  );

  app.post(
    '/api/v1/teacher/questions/drafts/:draftId/reject',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['teacher', 'admin']) },
    async (request) => {
      assertCsrfHeaders(request, env.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const { draftId } = z.object({ draftId: uuidParamSchema }).parse(request.params);
      const { reason } = rejectDraftSchema.parse(request.body);
      const rejected = await rejectTeacherDraft(
        db,
        actor.sub,
        actor.role === 'admin',
        draftId,
        reason
      );
      return { ok: true, data: rejected };
    }
  );

  app.get(
    '/api/v1/teacher/questions',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['teacher', 'admin']) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const query = questionFilterQuerySchema.parse(request.query);
      const result = await listTeacherQuestions(db, actor.sub, actor.role === 'admin', query);
      return { ok: true, data: result };
    }
  );

  app.patch(
    '/api/v1/teacher/questions/:questionId',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['teacher', 'admin']) },
    async (request) => {
      assertCsrfHeaders(request, env.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const { questionId } = z.object({ questionId: uuidParamSchema }).parse(request.params);
      const parsed = updateQuestionSchema.parse(request.body);
      const updated = await updateApprovedQuestion(
        db,
        actor.sub,
        actor.role === 'admin',
        questionId,
        parsed
      );
      return { ok: true, data: updated };
    }
  );

  app.post(
    '/api/v1/teacher/questions/:questionId/archive',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['teacher', 'admin']) },
    async (request) => {
      assertCsrfHeaders(request, env.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const { questionId } = z.object({ questionId: uuidParamSchema }).parse(request.params);
      await archiveQuestion(db, actor.sub, actor.role === 'admin', questionId);
      return { ok: true, data: { archived: true } };
    }
  );

  // Student-facing approved question delivery (NEVER returns answer keys)
  app.get(
    '/api/v1/student/questions',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['student']) },
    async (request) => {
      const query = questionFilterQuerySchema.parse(request.query);
      const result = await listStudentQuestions(db, query);
      return { ok: true, data: result };
    }
  );

  app.post(
    '/api/v1/student/questions/:questionId/check',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['student']) },
    async (request) => {
      assertCsrfHeaders(request, env.CORS_ORIGINS);
      const { questionId } = z.object({ questionId: uuidParamSchema }).parse(request.params);
      const parsed = checkAnswerSchema.parse(request.body);
      const result = await checkStudentAnswer(db, questionId, parsed);
      return { ok: true, data: result };
    }
  );

  // ---------------------------------------------------------------------------
  // 7. Phase 5: Core Single-Player Game Engine & Mistake Bank
  //    (Strictly single-player; multiplayer deferred to Phase 6)
  // ---------------------------------------------------------------------------
  app.get(
    '/api/v1/student/dashboard',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['student']) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const summary = await getStudentDashboardSummary(db, actor.sub);
      return { ok: true, data: summary };
    }
  );

  app.get(
    '/api/v1/student/games',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['student']) },
    async () => {
      return { ok: true, data: GAME_CATALOG };
    }
  );

  app.post(
    '/api/v1/student/games/:gameType/sessions',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['student']) },
    async (request, reply) => {
      assertCsrfHeaders(request, env.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const { gameType } = z
        .object({ gameType: z.enum(SINGLE_PLAYER_GAME_TYPES) })
        .parse(request.params);
      const parsed = startGameSessionSchema.parse(request.body ?? {});
      const session = await startSinglePlayerSession(
        db,
        actor.sub,
        gameType as SinglePlayerGameType,
        parsed
      );
      return reply.status(201).send({ ok: true, data: session });
    }
  );

  app.get(
    '/api/v1/student/games/sessions/:sessionId',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['student']) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const { sessionId } = z.object({ sessionId: uuidParamSchema }).parse(request.params);
      const session = await getSinglePlayerSession(db, actor.sub, sessionId);
      return { ok: true, data: session };
    }
  );

  app.post(
    '/api/v1/student/games/sessions/:sessionId/answers',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['student']) },
    async (request) => {
      assertCsrfHeaders(request, env.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const { sessionId } = z.object({ sessionId: uuidParamSchema }).parse(request.params);
      const parsed = submitGameAnswerSchema.parse(request.body);
      const feedback = await submitSinglePlayerAnswer(db, actor.sub, sessionId, parsed);
      return { ok: true, data: feedback };
    }
  );

  app.post(
    '/api/v1/student/games/sessions/:sessionId/complete',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['student']) },
    async (request) => {
      assertCsrfHeaders(request, env.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const { sessionId } = z.object({ sessionId: uuidParamSchema }).parse(request.params);
      const result = await completeSinglePlayerSession(db, actor.sub, sessionId);
      return { ok: true, data: result };
    }
  );

  app.post(
    '/api/v1/student/games/sessions/:sessionId/abandon',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['student']) },
    async (request) => {
      assertCsrfHeaders(request, env.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const { sessionId } = z.object({ sessionId: uuidParamSchema }).parse(request.params);
      await abandonSinglePlayerSession(db, actor.sub, sessionId);
      return { ok: true, data: { abandoned: true } };
    }
  );

  app.get(
    '/api/v1/student/games/results',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['student']) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const results = await listStudentGameResults(db, actor.sub);
      return { ok: true, data: results };
    }
  );

  app.get(
    '/api/v1/student/mistakes',
    { preHandler: requireRoles(env.JWT_SECRET, db, ['student']) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError('ERR_UNAUTHORIZED', 401);
      const overview = await getStudentMistakeBankOverview(db, actor.sub);
      return { ok: true, data: overview };
    }
  );

  return app;
}
