import crypto from 'node:crypto';
import { USER_ROLES, type UserRole } from '@eduquest/shared';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { jwtVerify, SignJWT } from 'jose';
import { z } from 'zod';
import type { DbAdapter } from '../db/client.js';
import { AppError } from '../errors/app-error.js';

export const JWT_ISSUER = 'eduquest-api';
export const JWT_AUDIENCE = 'eduquest-client';
export const ACCESS_COOKIE_NAME = 'eq_access';
export const REFRESH_COOKIE_NAME = 'eq_refresh';
export const ACCESS_TOKEN_TTL_SEC = 15 * 60; // 15 minutes
export const REFRESH_TOKEN_TTL_SEC = 14 * 24 * 3600; // 14 days

const verifiedClaimsSchema = z.object({
  sub: z.string().uuid(),
  principalType: z.enum(['adult', 'student']),
  role: z.enum(USER_ROLES),
  sid: z.string().uuid(),
  jti: z.string().min(8),
  iat: z.number().int(),
  exp: z.number().int(),
});

export type VerifiedTokenClaims = z.infer<typeof verifiedClaimsSchema>;

declare module 'fastify' {
  interface FastifyRequest {
    authActor?: VerifiedTokenClaims;
  }
}

export interface IssueAccessTokenInput {
  sub: string;
  principalType: 'adult' | 'student';
  role: UserRole;
  sessionId: string;
}

export async function signAccessToken(
  input: IssueAccessTokenInput,
  secret: string,
  ttlSeconds = ACCESS_TOKEN_TTL_SEC
): Promise<string> {
  const key = new TextEncoder().encode(secret);
  // Zero PII inside JWT claims: only opaque IDs, role, and session ID.
  return new SignJWT({
    principalType: input.principalType,
    role: input.role,
    sid: input.sessionId,
  })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(input.sub)
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setJti(crypto.randomUUID())
    .setIssuedAt()
    .setExpirationTime(`${ttlSeconds}s`)
    .sign(key);
}

export async function verifyAccessToken(
  token: string,
  secret: string
): Promise<VerifiedTokenClaims> {
  const key = new TextEncoder().encode(secret);
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ['HS256'],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
    const parsed = verifiedClaimsSchema.safeParse(payload);
    if (!parsed.success) {
      throw new AppError('ERR_UNAUTHORIZED', 401);
    }
    return parsed.data;
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    throw new AppError('ERR_UNAUTHORIZED', 401, 'Sessiya etibarsızdır və ya müddəti bitib.');
  }
}

function extractAccessToken(request: FastifyRequest): string | null {
  const cookieToken = request.cookies?.[ACCESS_COOKIE_NAME];
  if (cookieToken && cookieToken.trim().length > 0) {
    return cookieToken.trim();
  }
  const header = request.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    const token = header.slice('Bearer '.length).trim();
    if (token.length > 0) return token;
  }
  return null;
}

/**
 * Verifies the access token signature, issuer, audience, expiration, AND confirms
 * the backing server-side session in auth_sessions has not been revoked or expired.
 */
export function requireAuth(secret: string, db: DbAdapter) {
  return async (request: FastifyRequest, _reply: FastifyReply): Promise<void> => {
    const token = extractAccessToken(request);
    if (!token) {
      throw new AppError('ERR_UNAUTHORIZED', 401);
    }
    const claims = await verifyAccessToken(token, secret);

    const activeSession = await db.query<{ session_id: string }>(
      `SELECT session_id
       FROM auth_sessions
       WHERE session_id = $1
         AND revoked_at IS NULL
         AND expires_at > NOW()`,
      [claims.sid]
    );

    if (activeSession.rows.length === 0) {
      throw new AppError('ERR_UNAUTHORIZED', 401, 'Sessiya ləğv edilib və ya müddəti bitib.');
    }

    request.authActor = claims;
  };
}

export function requireRoles(secret: string, db: DbAdapter, allowedRoles: readonly UserRole[]) {
  const authHook = requireAuth(secret, db);
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    await authHook(request, reply);
    if (!request.authActor || !allowedRoles.includes(request.authActor.role)) {
      throw new AppError('ERR_FORBIDDEN', 403);
    }
  };
}

export function assertCsrfHeaders(
  request: FastifyRequest,
  allowedOrigins: readonly string[]
): void {
  const clientType = request.headers['x-client-type'];
  if (clientType === 'mobile') {
    return;
  }
  if (clientType !== 'web') {
    throw new AppError(
      'ERR_FORBIDDEN',
      403,
      'CSRF təhlükəsizlik başlığı (X-Client-Type) çatışmır.'
    );
  }
  const origin = request.headers.origin;
  if (origin && !allowedOrigins.includes(origin)) {
    throw new AppError('ERR_FORBIDDEN', 403, 'İcazə verilməyən mənbə (Origin) sorğusu.');
  }
}

export function setAuthCookies(
  reply: FastifyReply,
  accessToken: string,
  rawRefreshToken: string,
  isProduction: boolean
): void {
  reply.setCookie(ACCESS_COOKIE_NAME, accessToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/api/v1',
    maxAge: ACCESS_TOKEN_TTL_SEC,
  });

  reply.setCookie(REFRESH_COOKIE_NAME, rawRefreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/api/v1/auth',
    maxAge: REFRESH_TOKEN_TTL_SEC,
  });
}

export function clearAuthCookies(reply: FastifyReply, isProduction: boolean): void {
  reply.clearCookie(ACCESS_COOKIE_NAME, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/api/v1',
  });
  reply.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/api/v1/auth',
  });
}
