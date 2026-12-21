import crypto from 'node:crypto';
import { USER_ROLES, type UserRole } from '@eduquest/shared';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { jwtVerify, SignJWT } from 'jose';
import { z } from 'zod';
import { AppError } from '../errors/app-error.js';

export const JWT_ISSUER = 'eduquest-api';
export const JWT_AUDIENCE = 'eduquest-client';
export const REFRESH_COOKIE_NAME = 'eq_refresh';

const verifiedClaimsSchema = z.object({
  sub: z.string().uuid(),
  principalType: z.enum(['adult', 'student']),
  role: z.enum(USER_ROLES),
  sid: z.string().uuid().optional(),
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
  sessionId?: string;
}

export async function signAccessToken(
  input: IssueAccessTokenInput,
  secret: string,
  ttlSeconds = 900
): Promise<string> {
  const key = new TextEncoder().encode(secret);
  // Zero child PII (no displayName or studentTag) inside unencrypted base64 JWT claims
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

export function requireAuth(secret: string) {
  return async (request: FastifyRequest, _reply: FastifyReply): Promise<void> => {
    const header = request.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw new AppError('ERR_UNAUTHORIZED', 401);
    }
    const token = header.slice('Bearer '.length).trim();
    request.authActor = await verifyAccessToken(token, secret);
  };
}

export function requireRoles(secret: string, allowedRoles: readonly UserRole[]) {
  const authHook = requireAuth(secret);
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

export function setRefreshCookie(
  reply: FastifyReply,
  rawRefreshToken: string,
  isProduction: boolean,
  maxAgeSec = 14 * 24 * 3600
): void {
  reply.setCookie(REFRESH_COOKIE_NAME, rawRefreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'strict',
    path: '/api/v1/auth',
    maxAge: maxAgeSec,
  });
}

export function clearRefreshCookie(reply: FastifyReply, isProduction: boolean): void {
  reply.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'strict',
    path: '/api/v1/auth',
  });
}
