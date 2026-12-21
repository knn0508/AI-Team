// ../../packages/shared/src/roles.ts
var USER_ROLES = ["student", "parent", "teacher", "admin"];
var ROOM_STATUSES = ["WAITING", "STARTING", "ACTIVE", "PAUSED", "FINISHED"];
var ROOM_GAME_MODES = ["tower_defense", "speed_race", "bazaar", "team_campaign"];
var VALID_ROOM_TRANSITIONS = {
  WAITING: ["STARTING", "FINISHED"],
  STARTING: ["ACTIVE", "PAUSED", "FINISHED"],
  ACTIVE: ["PAUSED", "FINISHED"],
  PAUSED: ["ACTIVE", "FINISHED"],
  FINISHED: []
};

// ../../packages/shared/src/errors.ts
var ERROR_MESSAGES_AZ = {
  ERR_VALIDATION: "Daxil edil\u0259n m\u0259lumatlar d\xFCzg\xFCn deyil.",
  ERR_UNAUTHORIZED: "Davam etm\u0259k \xFC\xE7\xFCn hesab\u0131n\u0131za daxil olun.",
  ERR_FORBIDDEN: "Bu b\xF6lm\u0259y\u0259 giri\u015F icaz\u0259niz yoxdur.",
  ERR_NOT_FOUND: "Axtard\u0131\u011F\u0131n\u0131z m\u0259lumat tap\u0131lmad\u0131.",
  ERR_RATE_LIMITED: "\xC7ox sayda sor\u011Fu g\xF6nd\u0259rildi. Z\u0259hm\u0259t olmasa bir q\u0259d\u0259r g\xF6zl\u0259yin.",
  ERR_CONFLICT: "Bu m\u0259lumat art\u0131q sistemd\u0259 m\xF6vcuddur.",
  ERR_DB_UNAVAILABLE: "Veril\u0259nl\u0259r bazas\u0131 il\u0259 \u0259laq\u0259 m\xFCv\u0259qq\u0259ti \u0259l\xE7atmazd\u0131r.",
  ERR_INTERNAL: "G\xF6zl\u0259nilm\u0259z sistem x\u0259tas\u0131 ba\u015F verdi."
};

// ../../packages/shared/src/schemas.ts
import { z } from "zod";
var EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
var INVITATION_CODE_REGEX = /^([0-9]{6}|[A-Z0-9]{2,4}-[A-Z0-9]{4,6}|[A-Z0-9]{6,12})$/;
var AZ_NAME_REGEX = /^[A-Za-zƏəİıÖöÜüŞşÇçĞğ\s.'-]+$/;
var emailSchema = z.string().trim().toLowerCase().regex(EMAIL_REGEX, "D\xFCzg\xFCn email \xFCnvan\u0131 daxil edin.");
var passwordSchema = z.string().min(8, "\u015Eifr\u0259 \u0259n az\u0131 8 simvoldan ibar\u0259t olmal\u0131d\u0131r.").max(128, "\u015Eifr\u0259 \u0259n \xE7ox 128 simvol ola bil\u0259r.").regex(/[A-Za-zƏəİıÖöÜüŞşÇçĞğ]/, "\u015Eifr\u0259d\u0259 \u0259n az\u0131 1 h\u0259rf olmal\u0131d\u0131r.").regex(/[0-9]/, "\u015Eifr\u0259d\u0259 \u0259n az\u0131 1 r\u0259q\u0259m olmal\u0131d\u0131r.");
var loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "\u015Eifr\u0259ni daxil edin.").max(128)
});
var registerParentSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  confirmPassword: z.string().min(1, "\u015Eifr\u0259 t\u0259krar\u0131n\u0131 daxil edin."),
  acceptedTerms: z.literal(true, {
    errorMap: () => ({ message: "\u0130stifad\u0259 \u015F\u0259rtl\u0259ri v\u0259 m\u0259xfilik siyas\u0259tini q\u0259bul etm\u0259lisiniz." })
  }),
  fullName: z.string().trim().min(2, "Ad \u0259n az\u0131 2 h\u0259rfd\u0259n ibar\u0259t olmal\u0131d\u0131r.").max(64, "Ad \u0259n \xE7ox 64 simvol ola bil\u0259r.").regex(AZ_NAME_REGEX, "Adda yaln\u0131z Az\u0259rbaycan \u0259lifbas\u0131n\u0131n h\u0259rfl\u0259ri istifad\u0259 oluna bil\u0259r.").optional()
}).refine((data) => data.password === data.confirmPassword, {
  path: ["confirmPassword"],
  message: "\u015Eifr\u0259l\u0259r uy\u011Fun g\u0259lmir."
});
var registerTeacherSchema = z.object({
  fullName: z.string().trim().min(2, "Ad v\u0259 soyad \u0259n az\u0131 2 h\u0259rfd\u0259n ibar\u0259t olmal\u0131d\u0131r.").max(64, "Ad v\u0259 soyad \u0259n \xE7ox 64 simvol ola bil\u0259r.").regex(AZ_NAME_REGEX, "Adda yaln\u0131z Az\u0259rbaycan \u0259lifbas\u0131n\u0131n h\u0259rfl\u0259ri istifad\u0259 oluna bil\u0259r."),
  email: emailSchema,
  password: passwordSchema,
  confirmPassword: z.string().min(1, "\u015Eifr\u0259 t\u0259krar\u0131n\u0131 daxil edin."),
  acceptedTerms: z.literal(true, {
    errorMap: () => ({ message: "\u0130stifad\u0259 \u015F\u0259rtl\u0259ri v\u0259 m\u0259xfilik siyas\u0259tini q\u0259bul etm\u0259lisiniz." })
  })
}).refine((data) => data.password === data.confirmPassword, {
  path: ["confirmPassword"],
  message: "\u015Eifr\u0259l\u0259r uy\u011Fun g\u0259lmir."
});
var registerStudentSchema = z.object({
  nickname: z.string().trim().min(2, "L\u0259q\u0259b (ad) \u0259n az\u0131 2 h\u0259rfd\u0259n ibar\u0259t olmal\u0131d\u0131r.").max(32, "L\u0259q\u0259b \u0259n \xE7ox 32 simvol ola bil\u0259r.").regex(AZ_NAME_REGEX, "L\u0259q\u0259bd\u0259 yaln\u0131z Az\u0259rbaycan \u0259lifbas\u0131n\u0131n h\u0259rfl\u0259ri istifad\u0259 oluna bil\u0259r."),
  email: emailSchema,
  password: passwordSchema,
  confirmPassword: z.string().min(1, "\u015Eifr\u0259 t\u0259krar\u0131n\u0131 daxil edin."),
  invitationCode: z.string().trim().toUpperCase().min(6, "D\u0259v\u0259t kodu \u0259n az\u0131 6 simvol olmal\u0131d\u0131r.").max(16, "D\u0259v\u0259t kodu d\xFCzg\xFCn formatda deyil.").regex(
    INVITATION_CODE_REGEX,
    "D\xFCzg\xFCn valideyn kodu (m\u0259s: 482910) v\u0259 ya sinif kodu (m\u0259s: RYZ-6A92) daxil edin."
  )
}).refine((data) => data.password === data.confirmPassword, {
  path: ["confirmPassword"],
  message: "\u015Eifr\u0259l\u0259r uy\u011Fun g\u0259lmir."
});
var validateInvitationCodeSchema = z.object({
  invitationCode: z.string().trim().toUpperCase().min(6, "D\u0259v\u0259t kodu \u0259n az\u0131 6 simvol olmal\u0131d\u0131r.").max(16, "D\u0259v\u0259t kodu d\xFCzg\xFCn formatda deyil.")
});
var createParentInvitationSchema = z.object({
  intendedGrade: z.number({ invalid_type_error: "Sinif s\u0259viyy\u0259sini se\xE7in." }).int().min(5, "Sinif 5\u201311 aral\u0131\u011F\u0131nda olmal\u0131d\u0131r.").max(11, "Sinif 5\u201311 aral\u0131\u011F\u0131nda olmal\u0131d\u0131r."),
  labelHint: z.string().trim().max(40, "Qeyd \u0259n \xE7ox 40 simvol ola bil\u0259r.").optional()
});
var createClassSchema = z.object({
  name: z.string().trim().min(2, "Sinif ad\u0131 \u0259n az\u0131 2 simvol olmal\u0131d\u0131r.").max(48, "Sinif ad\u0131 \u0259n \xE7ox 48 simvol ola bil\u0259r."),
  gradeLevel: z.number({ invalid_type_error: "Sinif s\u0259viyy\u0259si r\u0259q\u0259ml\u0259 se\xE7ilm\u0259lidir." }).int().min(5, "Sinif 5\u201311 aral\u0131\u011F\u0131nda olmal\u0131d\u0131r.").max(11, "Sinif 5\u201311 aral\u0131\u011F\u0131nda olmal\u0131d\u0131r."),
  subjectSlug: z.literal("mathematics").default("mathematics")
});
var studentEnrollClassSchema = z.object({
  classCode: z.string().trim().toUpperCase().min(6, "Sinif kodunu d\xFCzg\xFCn daxil edin.").max(16, "Sinif kodunu d\xFCzg\xFCn daxil edin.")
});
var roomPinJoinSchema = z.object({
  roomPin: z.string().trim().regex(/^[0-9]{6}$/, "Canl\u0131 oyun ota\u011F\u0131n\u0131n P\u0130N kodu 6 r\u0259q\u0259mli olmal\u0131d\u0131r.")
});
var healthStatusSchema = z.object({
  service: z.literal("eduquest-api"),
  status: z.enum(["healthy", "degraded"]),
  version: z.string(),
  timestamp: z.string(),
  database: z.enum(["connected", "disconnected"]),
  environment: z.enum(["development", "test", "production"])
});
var userRoleSchema = z.enum(USER_ROLES);
var updateClassSchema = z.object({
  name: z.string().trim().min(2, "Sinif ad\u0131 \u0259n az\u0131 2 simvol olmal\u0131d\u0131r.").max(48, "Sinif ad\u0131 \u0259n \xE7ox 48 simvol ola bil\u0259r.").optional(),
  gradeLevel: z.number({ invalid_type_error: "Sinif s\u0259viyy\u0259si r\u0259q\u0259ml\u0259 se\xE7ilm\u0259lidir." }).int().min(5, "Sinif 5\u201311 aral\u0131\u011F\u0131nda olmal\u0131d\u0131r.").max(11, "Sinif 5\u201311 aral\u0131\u011F\u0131nda olmal\u0131d\u0131r.").optional(),
  isJoinLocked: z.boolean().optional()
});
var createRoomSchema = z.object({
  title: z.string().trim().min(2, "Otaq ad\u0131 \u0259n az\u0131 2 simvol olmal\u0131d\u0131r.").max(64, "Otaq ad\u0131 \u0259n \xE7ox 64 simvol ola bil\u0259r."),
  classId: z.string().uuid("D\xFCzg\xFCn sinif se\xE7in."),
  gameMode: z.enum(ROOM_GAME_MODES, {
    errorMap: () => ({ message: "Oyun rejimini se\xE7in." })
  }),
  gradeLevel: z.number({ invalid_type_error: "Sinif s\u0259viyy\u0259si se\xE7ilm\u0259lidir." }).int().min(5, "Sinif 5\u201311 aral\u0131\u011F\u0131nda olmal\u0131d\u0131r.").max(11, "Sinif 5\u201311 aral\u0131\u011F\u0131nda olmal\u0131d\u0131r."),
  topicIds: z.array(z.string().uuid()).min(1, "\u018Fn az\u0131 1 m\xF6vzu se\xE7ilm\u0259lidir.").max(6, "\u018Fn \xE7ox 6 m\xF6vzu se\xE7il\u0259 bil\u0259r."),
  questionCount: z.number({ invalid_type_error: "Sual say\u0131 r\u0259q\u0259m olmal\u0131d\u0131r." }).int().min(5, "Minimum 5 sual se\xE7in.").max(30, "Maksimum 30 sual se\xE7in."),
  durationSec: z.number({ invalid_type_error: "M\xFCdd\u0259t r\u0259q\u0259m olmal\u0131d\u0131r." }).int().min(60, "Minimum m\xFCdd\u0259t 1 d\u0259qiq\u0259dir (60 san).").max(3600, "Maksimum m\xFCdd\u0259t 60 d\u0259qiq\u0259dir (3600 san).")
});
var transitionRoomStatusSchema = z.object({
  nextStatus: z.enum(ROOM_STATUSES, {
    errorMap: () => ({ message: "Etibars\u0131z otaq v\u0259ziyy\u0259ti." })
  })
});

// src/app.ts
import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import Fastify from "fastify";
import { z as z3 } from "zod";

// src/errors/app-error.ts
var AppError = class extends Error {
  code;
  statusCode;
  messageAz;
  details;
  constructor(code, statusCode, messageAz, details) {
    const resolvedMessage = messageAz ?? ERROR_MESSAGES_AZ[code];
    super(resolvedMessage);
    this.name = "AppError";
    this.code = code;
    this.statusCode = statusCode;
    this.messageAz = resolvedMessage;
    this.details = details;
  }
};

// src/plugins/auth-context.ts
import crypto from "node:crypto";
import { jwtVerify, SignJWT } from "jose";
import { z as z2 } from "zod";
var JWT_ISSUER = "eduquest-api";
var JWT_AUDIENCE = "eduquest-client";
var ACCESS_COOKIE_NAME = "eq_access";
var REFRESH_COOKIE_NAME = "eq_refresh";
var ACCESS_TOKEN_TTL_SEC = 15 * 60;
var REFRESH_TOKEN_TTL_SEC = 14 * 24 * 3600;
var verifiedClaimsSchema = z2.object({
  sub: z2.string().uuid(),
  principalType: z2.enum(["adult", "student"]),
  role: z2.enum(USER_ROLES),
  sid: z2.string().uuid(),
  jti: z2.string().min(8),
  iat: z2.number().int(),
  exp: z2.number().int()
});
async function signAccessToken(input, secret, ttlSeconds = ACCESS_TOKEN_TTL_SEC) {
  const key = new TextEncoder().encode(secret);
  return new SignJWT({
    principalType: input.principalType,
    role: input.role,
    sid: input.sessionId
  }).setProtectedHeader({ alg: "HS256", typ: "JWT" }).setSubject(input.sub).setIssuer(JWT_ISSUER).setAudience(JWT_AUDIENCE).setJti(crypto.randomUUID()).setIssuedAt().setExpirationTime(`${ttlSeconds}s`).sign(key);
}
async function verifyAccessToken(token, secret) {
  const key = new TextEncoder().encode(secret);
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["HS256"],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE
    });
    const parsed = verifiedClaimsSchema.safeParse(payload);
    if (!parsed.success) {
      throw new AppError("ERR_UNAUTHORIZED", 401);
    }
    return parsed.data;
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    throw new AppError("ERR_UNAUTHORIZED", 401, "Sessiya etibars\u0131zd\u0131r v\u0259 ya m\xFCdd\u0259ti bitib.");
  }
}
function extractAccessToken(request) {
  const cookieToken = request.cookies?.[ACCESS_COOKIE_NAME];
  if (cookieToken && cookieToken.trim().length > 0) {
    return cookieToken.trim();
  }
  const header = request.headers.authorization;
  if (header?.startsWith("Bearer ")) {
    const token = header.slice("Bearer ".length).trim();
    if (token.length > 0) return token;
  }
  return null;
}
function requireAuth(secret, db2) {
  return async (request, _reply) => {
    const token = extractAccessToken(request);
    if (!token) {
      throw new AppError("ERR_UNAUTHORIZED", 401);
    }
    const claims = await verifyAccessToken(token, secret);
    const activeSession = await db2.query(
      `SELECT session_id
       FROM auth_sessions
       WHERE session_id = $1
         AND revoked_at IS NULL
         AND expires_at > NOW()`,
      [claims.sid]
    );
    if (activeSession.rows.length === 0) {
      throw new AppError("ERR_UNAUTHORIZED", 401, "Sessiya l\u0259\u011Fv edilib v\u0259 ya m\xFCdd\u0259ti bitib.");
    }
    request.authActor = claims;
  };
}
function requireRoles(secret, db2, allowedRoles) {
  const authHook = requireAuth(secret, db2);
  return async (request, reply) => {
    await authHook(request, reply);
    if (!request.authActor || !allowedRoles.includes(request.authActor.role)) {
      throw new AppError("ERR_FORBIDDEN", 403);
    }
  };
}
function assertCsrfHeaders(request, allowedOrigins) {
  const clientType = request.headers["x-client-type"];
  if (clientType === "mobile") {
    return;
  }
  if (clientType !== "web") {
    throw new AppError(
      "ERR_FORBIDDEN",
      403,
      "CSRF t\u0259hl\xFCk\u0259sizlik ba\u015Fl\u0131\u011F\u0131 (X-Client-Type) \xE7at\u0131\u015Fm\u0131r."
    );
  }
  const origin = request.headers.origin;
  if (origin && !allowedOrigins.includes(origin)) {
    throw new AppError("ERR_FORBIDDEN", 403, "\u0130caz\u0259 verilm\u0259y\u0259n m\u0259nb\u0259 (Origin) sor\u011Fusu.");
  }
}
function setAuthCookies(reply, accessToken, rawRefreshToken, isProduction) {
  reply.setCookie(ACCESS_COOKIE_NAME, accessToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/api/v1",
    maxAge: ACCESS_TOKEN_TTL_SEC
  });
  reply.setCookie(REFRESH_COOKIE_NAME, rawRefreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/api/v1/auth",
    maxAge: REFRESH_TOKEN_TTL_SEC
  });
}
function clearAuthCookies(reply, isProduction) {
  reply.clearCookie(ACCESS_COOKIE_NAME, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/api/v1"
  });
  reply.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/api/v1/auth"
  });
}

// src/plugins/error-handler.ts
import { ZodError } from "zod";
function registerErrorHandler(app2) {
  app2.setNotFoundHandler((request, reply) => {
    const payload = {
      ok: false,
      error: {
        code: "ERR_NOT_FOUND",
        messageAz: `Mar\u015Frut tap\u0131lmad\u0131: ${request.method} ${request.url}`,
        requestId: request.id
      }
    };
    reply.status(404).send(payload);
  });
  app2.setErrorHandler((error, request, reply) => {
    if (error instanceof ZodError) {
      const payload2 = {
        ok: false,
        error: {
          code: "ERR_VALIDATION",
          messageAz: ERROR_MESSAGES_AZ.ERR_VALIDATION,
          details: error.issues.map((issue) => ({
            field: issue.path.join("."),
            messageAz: issue.message
          })),
          requestId: request.id
        }
      };
      reply.status(400).send(payload2);
      return;
    }
    if (error instanceof AppError) {
      const payload2 = {
        ok: false,
        error: {
          code: error.code,
          messageAz: error.messageAz,
          details: error.details,
          requestId: request.id
        }
      };
      reply.status(error.statusCode).send(payload2);
      return;
    }
    request.log.error({ err: error, requestId: request.id }, "Unhandled API error");
    const payload = {
      ok: false,
      error: {
        code: "ERR_INTERNAL",
        messageAz: ERROR_MESSAGES_AZ.ERR_INTERNAL,
        requestId: request.id
      }
    };
    reply.status(500).send(payload);
  });
}

// src/security/crypto.ts
import crypto2 from "node:crypto";
import { hash as argon2Hash, verify as argon2Verify } from "@node-rs/argon2";
var ARGON2ID_OPTIONS = {
  algorithm: 2,
  // Argon2id (avoids ambient const enum under isolatedModules)
  memoryCost: 19456,
  // 19 MiB per OWASP recommendation
  timeCost: 2,
  parallelism: 1
};
var STUDENT_TAG_WORDS = ["QARTAL", "ULDUZ", "\u015E\u0130M\u015E\u018FK", "X\u018FZ\u018FR", "Z\u0130RV\u018F", "QALA", "G\xDCN\u018F\u015E", "TUFAN"];
var CLASS_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
async function hashPassword(plainPassword) {
  return argon2Hash(plainPassword, ARGON2ID_OPTIONS);
}
async function verifyPassword(plainPassword, storedHash) {
  try {
    return await argon2Verify(storedHash, plainPassword);
  } catch {
    return false;
  }
}
function hashInvitationCode(rawCode, invitePepper) {
  const normalized = rawCode.trim().toUpperCase();
  return crypto2.createHmac("sha256", invitePepper).update(`invite:${normalized}`).digest("hex");
}
function generateParentInvitationCode() {
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += CLASS_CODE_ALPHABET[crypto2.randomInt(CLASS_CODE_ALPHABET.length)];
  }
  return code;
}
function generateClassCode(gradeLevel) {
  let suffix = "";
  for (let i = 0; i < 3; i++) {
    suffix += CLASS_CODE_ALPHABET[crypto2.randomInt(CLASS_CODE_ALPHABET.length)];
  }
  return `RYZ-${gradeLevel}${suffix}`;
}
function generateStudentTag() {
  const word = STUDENT_TAG_WORDS[crypto2.randomInt(STUDENT_TAG_WORDS.length)] ?? "QARTAL";
  const digits = crypto2.randomInt(1e3, 9999);
  return `${word}-${digits}`;
}
function hashRefreshToken(rawToken) {
  return crypto2.createHash("sha256").update(rawToken).digest("hex");
}
function generateOpaqueRefreshToken() {
  return crypto2.randomBytes(32).toString("base64url");
}
function generateRoomPin() {
  return String(crypto2.randomInt(1e5, 1e6));
}

// src/services/auth-service.ts
var INVALID_CREDENTIALS_MSG = "Email v\u0259 ya \u015Fifr\u0259 yanl\u0131\u015Fd\u0131r.";
var dummyPasswordHashPromise = null;
function getDummyPasswordHash() {
  if (!dummyPasswordHashPromise) {
    dummyPasswordHashPromise = hashPassword("EduQuestDummyTimingEqualizer#2026");
  }
  return dummyPasswordHashPromise;
}
function isPgUniqueViolation(err) {
  return typeof err === "object" && err !== null && "code" in err && err.code === "23505";
}
async function createSessionInTx(tx, env2, user) {
  const principalType = user.role === "student" ? "student" : "adult";
  const rawRefreshToken = generateOpaqueRefreshToken();
  const refreshHash = hashRefreshToken(rawRefreshToken);
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_SEC * 1e3).toISOString();
  const sessionRes = await tx.query(
    `INSERT INTO auth_sessions (principal_type, principal_id, role, refresh_token_hash, expires_at)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING session_id`,
    [principalType, user.userId, user.role, refreshHash, expiresAt]
  );
  const sessionId = sessionRes.rows[0]?.session_id;
  if (!sessionId) {
    throw new AppError("ERR_INTERNAL", 500);
  }
  const accessToken = await signAccessToken(
    {
      sub: user.userId,
      principalType,
      role: user.role,
      sessionId
    },
    env2.JWT_SECRET
  );
  return { user, accessToken, rawRefreshToken };
}
async function loadAuthUserById(db2, userId) {
  const res = await db2.query(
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
    studentId: row.student_id ?? void 0,
    gradeLevel: row.grade_level ?? void 0,
    studentTag: row.student_tag ?? void 0
  };
}
async function registerParentAccount(db2, env2, input) {
  const normalizedEmail = input.email.trim().toLowerCase();
  const displayName = input.fullName?.trim() || "Valideyn";
  const passwordHash = await hashPassword(input.password);
  try {
    return await db2.withTransaction(async (tx) => {
      const existing = await tx.query(
        "SELECT user_id FROM users WHERE lower(email) = $1",
        [normalizedEmail]
      );
      if (existing.rows.length > 0) {
        throw new AppError("ERR_CONFLICT", 409, "Bu email \xFCnvan\u0131 il\u0259 art\u0131q hesab m\xF6vcuddur.");
      }
      const userRes = await tx.query(
        `INSERT INTO users (role, email, password_hash, full_name, terms_accepted_at, last_login_at)
         VALUES ('parent', $1, $2, $3, NOW(), NOW())
         RETURNING user_id`,
        [normalizedEmail, passwordHash, displayName]
      );
      const userId = userRes.rows[0]?.user_id;
      if (!userId) {
        throw new AppError("ERR_INTERNAL", 500);
      }
      await tx.query("INSERT INTO parent_profiles (user_id) VALUES ($1)", [userId]);
      const authUser = {
        subjectId: userId,
        userId,
        role: "parent",
        email: normalizedEmail,
        displayName
      };
      return createSessionInTx(tx, env2, authUser);
    });
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      throw new AppError("ERR_CONFLICT", 409, "Bu email \xFCnvan\u0131 il\u0259 art\u0131q hesab m\xF6vcuddur.");
    }
    throw err;
  }
}
async function registerTeacherAccount(db2, env2, input) {
  const normalizedEmail = input.email.trim().toLowerCase();
  const fullName = input.fullName.trim();
  const passwordHash = await hashPassword(input.password);
  try {
    return await db2.withTransaction(async (tx) => {
      const existing = await tx.query(
        "SELECT user_id FROM users WHERE lower(email) = $1",
        [normalizedEmail]
      );
      if (existing.rows.length > 0) {
        throw new AppError("ERR_CONFLICT", 409, "Bu email \xFCnvan\u0131 il\u0259 art\u0131q hesab m\xF6vcuddur.");
      }
      const userRes = await tx.query(
        `INSERT INTO users (role, email, password_hash, full_name, terms_accepted_at, last_login_at)
         VALUES ('teacher', $1, $2, $3, NOW(), NOW())
         RETURNING user_id`,
        [normalizedEmail, passwordHash, fullName]
      );
      const userId = userRes.rows[0]?.user_id;
      if (!userId) {
        throw new AppError("ERR_INTERNAL", 500);
      }
      await tx.query("INSERT INTO teacher_profiles (user_id, primary_subject) VALUES ($1, $2)", [
        userId,
        "mathematics"
      ]);
      const authUser = {
        subjectId: userId,
        userId,
        role: "teacher",
        email: normalizedEmail,
        displayName: fullName
      };
      return createSessionInTx(tx, env2, authUser);
    });
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      throw new AppError("ERR_CONFLICT", 409, "Bu email \xFCnvan\u0131 il\u0259 art\u0131q hesab m\xF6vcuddur.");
    }
    throw err;
  }
}
async function validateInvitationCode(db2, env2, rawCode) {
  const codeHash = hashInvitationCode(rawCode, env2.INVITE_CODE_PEPPER);
  const inviteRes = await db2.query(
    `SELECT invite_id, purpose, intended_grade, status, expires_at, consumed_at
     FROM student_invite_codes
     WHERE code_hash = $1`,
    [codeHash]
  );
  const invite = inviteRes.rows[0];
  if (invite) {
    if (invite.status === "consumed" || invite.consumed_at !== null) {
      return {
        valid: false,
        status: "consumed",
        kind: invite.purpose === "teacher_class_invite" ? "teacher_class" : "parent",
        messageAz: "Bu d\u0259v\u0259t kodu art\u0131q istifad\u0259 olunub."
      };
    }
    if (invite.status === "revoked") {
      return {
        valid: false,
        status: "revoked",
        kind: invite.purpose === "teacher_class_invite" ? "teacher_class" : "parent",
        messageAz: "Bu d\u0259v\u0259t kodu l\u0259\u011Fv edilib."
      };
    }
    if (new Date(invite.expires_at).getTime() <= Date.now() || invite.status === "expired") {
      return {
        valid: false,
        status: "expired",
        kind: invite.purpose === "teacher_class_invite" ? "teacher_class" : "parent",
        messageAz: "Bu d\u0259v\u0259t kodunun m\xFCdd\u0259ti bitib."
      };
    }
    return {
      valid: true,
      status: "valid",
      kind: invite.purpose === "teacher_class_invite" ? "teacher_class" : "parent",
      gradeLevel: invite.intended_grade ?? void 0,
      messageAz: invite.purpose === "teacher_class_invite" ? `M\xFC\u0259llim sinif d\u0259v\u0259t kodu t\u0259sdiql\u0259ndi (${invite.intended_grade ?? 6}-c\u0131 sinif).` : `Valideyn d\u0259v\u0259t kodu t\u0259sdiql\u0259ndi (${invite.intended_grade ?? 6}-c\u0131 sinif).`
    };
  }
  const classRes = await db2.query(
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
        status: "revoked",
        kind: "teacher_class",
        messageAz: "Bu sinf\u0259 yeni \u015Fagird qo\u015Fulmas\u0131 haz\u0131rda ba\u011Fl\u0131d\u0131r."
      };
    }
    return {
      valid: true,
      status: "valid",
      kind: "teacher_class",
      gradeLevel: cls.grade_level,
      messageAz: `M\xFC\u0259llim sinif d\u0259v\u0259t kodu t\u0259sdiql\u0259ndi (${cls.grade_level}-ci sinif).`
    };
  }
  return {
    valid: false,
    status: "invalid",
    messageAz: "D\u0259v\u0259t kodu tap\u0131lmad\u0131 v\u0259 ya yanl\u0131\u015Fd\u0131r."
  };
}
async function registerStudentAccount(db2, env2, input) {
  const normalizedEmail = input.email.trim().toLowerCase();
  const nickname = input.nickname.trim();
  const passwordHash = await hashPassword(input.password);
  const codeHash = hashInvitationCode(input.invitationCode, env2.INVITE_CODE_PEPPER);
  try {
    return await db2.withTransaction(async (tx) => {
      const existing = await tx.query(
        "SELECT user_id FROM users WHERE lower(email) = $1",
        [normalizedEmail]
      );
      if (existing.rows.length > 0) {
        throw new AppError("ERR_CONFLICT", 409, "Bu email \xFCnvan\u0131 il\u0259 art\u0131q hesab m\xF6vcuddur.");
      }
      const inviteRes = await tx.query(
        `SELECT invite_id, purpose, issuer_user_id, intended_grade, status, expires_at, consumed_at
         FROM student_invite_codes
         WHERE code_hash = $1
         FOR UPDATE`,
        [codeHash]
      );
      const invite = inviteRes.rows[0];
      if (invite) {
        if (invite.status === "consumed" || invite.consumed_at !== null) {
          throw new AppError("ERR_CONFLICT", 409, "Bu d\u0259v\u0259t kodu art\u0131q istifad\u0259 olunub.");
        }
        if (invite.status === "revoked") {
          throw new AppError("ERR_FORBIDDEN", 403, "Bu d\u0259v\u0259t kodu l\u0259\u011Fv edilib.");
        }
        if (new Date(invite.expires_at).getTime() <= Date.now() || invite.status === "expired") {
          await tx.query(
            `UPDATE student_invite_codes SET status = 'expired' WHERE invite_id = $1`,
            [invite.invite_id]
          );
          throw new AppError("ERR_FORBIDDEN", 403, "Bu d\u0259v\u0259t kodunun m\xFCdd\u0259ti bitib.");
        }
        const gradeLevel2 = invite.intended_grade ?? 6;
        const userRes2 = await tx.query(
          `INSERT INTO users (role, email, password_hash, full_name, terms_accepted_at, last_login_at)
           VALUES ('student', $1, $2, $3, NOW(), NOW())
           RETURNING user_id`,
          [normalizedEmail, passwordHash, nickname]
        );
        const userId2 = userRes2.rows[0]?.user_id;
        if (!userId2) throw new AppError("ERR_INTERNAL", 500);
        const studentTag2 = generateStudentTag();
        const studentRes2 = await tx.query(
          `INSERT INTO student_profiles (user_id, student_tag, pin_hash, activation_status, display_name, grade_level, origin_type)
           VALUES ($1, $2, NULL, 'pending_activation', $3, $4, 'parent_code')
           RETURNING student_id`,
          [userId2, studentTag2, nickname, gradeLevel2]
        );
        const studentId2 = studentRes2.rows[0]?.student_id;
        if (!studentId2) throw new AppError("ERR_INTERNAL", 500);
        await tx.query(
          `INSERT INTO parent_student_links (parent_user_id, student_id, relationship)
           VALUES ($1, $2, 'guardian')`,
          [invite.issuer_user_id, studentId2]
        );
        await tx.query(
          `INSERT INTO student_wallets (student_id) VALUES ($1) ON CONFLICT DO NOTHING`,
          [studentId2]
        );
        await tx.query(
          `UPDATE student_invite_codes
           SET status = 'consumed', consumed_at = NOW(), consumed_by_student_id = $2
           WHERE invite_id = $1`,
          [invite.invite_id, studentId2]
        );
        const authUser2 = {
          subjectId: userId2,
          userId: userId2,
          role: "student",
          email: normalizedEmail,
          displayName: nickname,
          gradeLevel: gradeLevel2,
          studentTag: studentTag2,
          studentId: studentId2
        };
        return createSessionInTx(tx, env2, authUser2);
      }
      const classRes = await tx.query(
        `SELECT class_id, grade_level, is_join_locked, archived_at
         FROM classes
         WHERE invite_code_hash = $1
         FOR UPDATE`,
        [codeHash]
      );
      const cls = classRes.rows[0];
      if (!cls) {
        throw new AppError("ERR_NOT_FOUND", 404, "D\u0259v\u0259t kodu tap\u0131lmad\u0131 v\u0259 ya yanl\u0131\u015Fd\u0131r.");
      }
      if (cls.archived_at !== null || cls.is_join_locked) {
        throw new AppError(
          "ERR_FORBIDDEN",
          403,
          "Bu sinf\u0259 yeni \u015Fagird qo\u015Fulmas\u0131 haz\u0131rda ba\u011Fl\u0131d\u0131r."
        );
      }
      const gradeLevel = cls.grade_level;
      const userRes = await tx.query(
        `INSERT INTO users (role, email, password_hash, full_name, terms_accepted_at, last_login_at)
         VALUES ('student', $1, $2, $3, NOW(), NOW())
         RETURNING user_id`,
        [normalizedEmail, passwordHash, nickname]
      );
      const userId = userRes.rows[0]?.user_id;
      if (!userId) throw new AppError("ERR_INTERNAL", 500);
      const studentTag = generateStudentTag();
      const studentRes = await tx.query(
        `INSERT INTO student_profiles (user_id, student_tag, pin_hash, activation_status, display_name, grade_level, origin_type)
         VALUES ($1, $2, NULL, 'pending_activation', $3, $4, 'class_code')
         RETURNING student_id`,
        [userId, studentTag, nickname, gradeLevel]
      );
      const studentId = studentRes.rows[0]?.student_id;
      if (!studentId) throw new AppError("ERR_INTERNAL", 500);
      await tx.query(
        `INSERT INTO class_enrollments (class_id, student_id, status, joined_via)
         VALUES ($1, $2, 'active', 'class_code')`,
        [cls.class_id, studentId]
      );
      await tx.query(
        `INSERT INTO student_wallets (student_id) VALUES ($1) ON CONFLICT DO NOTHING`,
        [studentId]
      );
      const authUser = {
        subjectId: userId,
        userId,
        role: "student",
        email: normalizedEmail,
        displayName: nickname,
        gradeLevel,
        studentTag,
        studentId
      };
      return createSessionInTx(tx, env2, authUser);
    });
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      throw new AppError("ERR_CONFLICT", 409, "Bu email \xFCnvan\u0131 il\u0259 art\u0131q hesab m\xF6vcuddur.");
    }
    throw err;
  }
}
async function loginWithEmailPassword(db2, env2, email, password) {
  const normalizedEmail = email.trim().toLowerCase();
  const userRes = await db2.query(
    `SELECT u.user_id, u.role, u.email, u.password_hash, u.full_name, u.is_active,
            sp.student_id, sp.grade_level, sp.student_tag
     FROM users u
     LEFT JOIN student_profiles sp ON sp.user_id = u.user_id
     WHERE lower(u.email) = $1`,
    [normalizedEmail]
  );
  const row = userRes.rows[0];
  const hashToVerify = row?.password_hash ?? await getDummyPasswordHash();
  const passwordValid = await verifyPassword(password, hashToVerify);
  if (!row || !row.is_active || !row.password_hash || !passwordValid) {
    throw new AppError("ERR_UNAUTHORIZED", 401, INVALID_CREDENTIALS_MSG);
  }
  return db2.withTransaction(async (tx) => {
    await tx.query("UPDATE users SET last_login_at = NOW() WHERE user_id = $1", [row.user_id]);
    const authUser = {
      subjectId: row.user_id,
      userId: row.user_id,
      role: row.role,
      email: row.email,
      displayName: row.full_name,
      studentId: row.student_id ?? void 0,
      gradeLevel: row.grade_level ?? void 0,
      studentTag: row.student_tag ?? void 0
    };
    return createSessionInTx(tx, env2, authUser);
  });
}
async function createParentInvitation(db2, env2, parentUserId, intendedGrade, labelHint) {
  let rawCode = "";
  let codeHash = "";
  for (let attempt = 0; attempt < 5; attempt++) {
    rawCode = generateParentInvitationCode();
    codeHash = hashInvitationCode(rawCode, env2.INVITE_CODE_PEPPER);
    const exists = await db2.query(
      "SELECT invite_id FROM student_invite_codes WHERE code_hash = $1",
      [codeHash]
    );
    if (exists.rows.length === 0) break;
  }
  const expiresAt = new Date(Date.now() + 72 * 3600 * 1e3).toISOString();
  const res = await db2.query(
    `INSERT INTO student_invite_codes
       (code_hash, purpose, issuer_user_id, intended_grade, label_hint, status, expires_at)
     VALUES ($1, 'parent_create_child', $2, $3, $4, 'active', $5)
     RETURNING invite_id, intended_grade, label_hint, status, expires_at, consumed_at, created_at`,
    [codeHash, parentUserId, intendedGrade, labelHint?.trim() || null, expiresAt]
  );
  const row = res.rows[0];
  if (!row) {
    throw new AppError("ERR_INTERNAL", 500);
  }
  return {
    inviteId: row.invite_id,
    intendedGrade: row.intended_grade,
    labelHint: row.label_hint,
    status: row.status,
    expiresAt: row.expires_at,
    consumedAt: row.consumed_at,
    createdAt: row.created_at,
    rawCode
  };
}
async function listParentInvitations(db2, parentUserId) {
  const res = await db2.query(
    `SELECT invite_id, intended_grade, label_hint, status, expires_at, consumed_at, created_at
     FROM student_invite_codes
     WHERE issuer_user_id = $1
       AND purpose = 'parent_create_child'
     ORDER BY created_at DESC`,
    [parentUserId]
  );
  return res.rows.map((row) => {
    const isPastExpiry = row.status === "active" && new Date(row.expires_at).getTime() <= Date.now();
    return {
      inviteId: row.invite_id,
      intendedGrade: row.intended_grade ?? 6,
      labelHint: row.label_hint,
      status: isPastExpiry ? "expired" : row.status,
      expiresAt: row.expires_at,
      consumedAt: row.consumed_at,
      createdAt: row.created_at
    };
  });
}
async function revokeParentInvitation(db2, parentUserId, inviteId) {
  const res = await db2.query(
    `UPDATE student_invite_codes
     SET status = 'revoked'
     WHERE invite_id = $1
       AND issuer_user_id = $2
       AND status = 'active'
     RETURNING invite_id`,
    [inviteId, parentUserId]
  );
  if (res.rows.length === 0) {
    throw new AppError("ERR_NOT_FOUND", 404, "Aktiv d\u0259v\u0259t kodu tap\u0131lmad\u0131.");
  }
}
async function listParentChildren(db2, parentUserId) {
  const res = await db2.query(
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
    createdAt: r.created_at
  }));
}
async function createTeacherClass(db2, env2, teacherUserId, name, gradeLevel) {
  let code = "";
  let codeHash = "";
  for (let attempt = 0; attempt < 5; attempt++) {
    code = generateClassCode(gradeLevel);
    codeHash = hashInvitationCode(code, env2.INVITE_CODE_PEPPER);
    const exists = await db2.query(
      "SELECT class_id FROM classes WHERE permanent_class_code = $1 OR invite_code_hash = $2",
      [code, codeHash]
    );
    if (exists.rows.length === 0) break;
  }
  const res = await db2.query(
    `INSERT INTO classes (teacher_user_id, name, grade_level, subject_slug, permanent_class_code, invite_code_hash)
     VALUES ($1, $2, $3, 'mathematics', $4, $5)
     RETURNING class_id, name, grade_level, subject_slug, permanent_class_code, is_join_locked, created_at`,
    [teacherUserId, name.trim(), gradeLevel, code, codeHash]
  );
  const row = res.rows[0];
  if (!row) throw new AppError("ERR_INTERNAL", 500);
  return {
    classId: row.class_id,
    name: row.name,
    gradeLevel: row.grade_level,
    subjectSlug: row.subject_slug,
    permanentClassCode: row.permanent_class_code,
    isJoinLocked: row.is_join_locked,
    studentCount: 0,
    createdAt: row.created_at
  };
}
async function listTeacherClasses(db2, teacherUserId) {
  const res = await db2.query(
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
    createdAt: r.created_at
  }));
}
async function getStudentSelfProfile(db2, userId) {
  const studentRes = await db2.query(
    `SELECT student_id, display_name, grade_level, student_tag, avatar_key, origin_type
     FROM student_profiles
     WHERE user_id = $1`,
    [userId]
  );
  const student = studentRes.rows[0];
  if (!student) {
    throw new AppError("ERR_NOT_FOUND", 404, "\u015Eagird profili tap\u0131lmad\u0131.");
  }
  const classesRes = await db2.query(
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
      subjectSlug: c.subject_slug
    }))
  };
}
async function enrollExistingStudentByClassCode(db2, env2, userId, rawClassCode) {
  const codeHash = hashInvitationCode(rawClassCode, env2.INVITE_CODE_PEPPER);
  await db2.withTransaction(async (tx) => {
    const studentRes = await tx.query(
      "SELECT student_id FROM student_profiles WHERE user_id = $1",
      [userId]
    );
    const studentId = studentRes.rows[0]?.student_id;
    if (!studentId) {
      throw new AppError("ERR_NOT_FOUND", 404, "\u015Eagird profili tap\u0131lmad\u0131.");
    }
    const classRes = await tx.query(
      `SELECT class_id, is_join_locked, archived_at
       FROM classes
       WHERE invite_code_hash = $1`,
      [codeHash]
    );
    const cls = classRes.rows[0];
    if (!cls) {
      throw new AppError("ERR_NOT_FOUND", 404, "Sinif kodu tap\u0131lmad\u0131.");
    }
    if (cls.archived_at !== null || cls.is_join_locked) {
      throw new AppError("ERR_FORBIDDEN", 403, "Bu sinf\u0259 qo\u015Fulma haz\u0131rda ba\u011Fl\u0131d\u0131r.");
    }
    await tx.query(
      `INSERT INTO class_enrollments (class_id, student_id, status, joined_via)
       VALUES ($1, $2, 'active', 'class_code')
       ON CONFLICT (class_id, student_id)
       DO UPDATE SET status = 'active'`,
      [cls.class_id, studentId]
    );
  });
  return getStudentSelfProfile(db2, userId);
}

// src/services/teacher-service.ts
function isPgUniqueViolation2(err) {
  return typeof err === "object" && err !== null && "code" in err && err.code === "23505";
}
function parseRoomConfig(raw) {
  const obj = raw ?? {};
  return {
    gradeLevel: Number(obj.gradeLevel ?? 6),
    topicIds: Array.isArray(obj.topicIds) ? obj.topicIds : [],
    topicTitlesAz: Array.isArray(obj.topicTitlesAz) ? obj.topicTitlesAz : [],
    questionCount: Number(obj.questionCount ?? 10),
    durationSec: Number(obj.durationSec ?? 600)
  };
}
function deriveMasteryBand(avgScore, attemptsCount) {
  if (attemptsCount < 5) return "insufficient_data";
  if (avgScore < 0.5) return "needs_support";
  if (avgScore < 0.7) return "developing";
  if (avgScore < 0.88) return "proficient";
  return "mastered";
}
async function listCurriculumTopics(db2, gradeLevel) {
  const res = gradeLevel !== void 0 ? await db2.query(
    `SELECT topic_id, grade_level, standard_code, title_az, sort_order
           FROM curriculum_topics
           WHERE subject_slug = 'mathematics' AND grade_level = $1
           ORDER BY grade_level ASC, sort_order ASC`,
    [gradeLevel]
  ) : await db2.query(
    `SELECT topic_id, grade_level, standard_code, title_az, sort_order
           FROM curriculum_topics
           WHERE subject_slug = 'mathematics'
           ORDER BY grade_level ASC, sort_order ASC`
  );
  return res.rows.map((r) => ({
    topicId: r.topic_id,
    gradeLevel: r.grade_level,
    standardCode: r.standard_code,
    titleAz: r.title_az,
    sortOrder: r.sort_order
  }));
}
async function assertClassOwnership(db2, teacherUserId, classId) {
  const res = await db2.query(
    `SELECT class_id, teacher_user_id, name, grade_level, subject_slug,
            permanent_class_code, is_join_locked, created_at
     FROM classes
     WHERE class_id = $1 AND archived_at IS NULL`,
    [classId]
  );
  const row = res.rows[0];
  if (!row) {
    throw new AppError("ERR_NOT_FOUND", 404, "Sinif tap\u0131lmad\u0131.");
  }
  if (row.teacher_user_id !== teacherUserId) {
    throw new AppError("ERR_FORBIDDEN", 403, "Bu sinf\u0259 giri\u015F icaz\u0259niz yoxdur.");
  }
  return row;
}
async function loadEnrolledStudents(db2, teacherUserId, classId) {
  const studentsRes = await db2.query(
    `SELECT sp.student_id, sp.display_name, sp.avatar_key, sp.grade_level, sp.student_tag,
            ce.joined_at,
            COALESCE(SUM(stm.attempts_count), 0) AS total_attempts,
            AVG(stm.mastery_score) FILTER (WHERE stm.attempts_count >= 5) AS avg_mastery,
            MAX(stm.last_practiced_at) AS last_active_at
     FROM class_enrollments ce
     JOIN student_profiles sp ON sp.student_id = ce.student_id
     LEFT JOIN student_topic_mastery stm ON stm.student_id = sp.student_id
     WHERE ce.class_id = $1 AND ce.status = 'active'
     GROUP BY sp.student_id, ce.joined_at
     ORDER BY sp.display_name ASC`,
    [classId]
  );
  const studentIds = studentsRes.rows.map((r) => r.student_id);
  const membershipsMap = /* @__PURE__ */ new Map();
  if (studentIds.length > 0) {
    const memRes = await db2.query(
      `SELECT ce.student_id, c.class_id, c.name, c.grade_level
       FROM class_enrollments ce
       JOIN classes c ON c.class_id = ce.class_id
       WHERE ce.student_id = ANY($1::uuid[])
         AND ce.status = 'active'
         AND c.teacher_user_id = $2
         AND c.archived_at IS NULL
       ORDER BY c.name ASC`,
      [studentIds, teacherUserId]
    );
    for (const m of memRes.rows) {
      const list = membershipsMap.get(m.student_id) ?? [];
      list.push({ classId: m.class_id, name: m.name, gradeLevel: m.grade_level });
      membershipsMap.set(m.student_id, list);
    }
  }
  return studentsRes.rows.map((r) => {
    const attempts = Number(r.total_attempts);
    const avg = r.avg_mastery !== null ? Number(r.avg_mastery) : 0;
    return {
      studentId: r.student_id,
      nickname: r.display_name,
      avatarKey: r.avatar_key,
      gradeLevel: r.grade_level,
      studentTag: r.student_tag,
      joinedAt: r.joined_at,
      progressPercent: attempts >= 5 ? Math.round(avg * 100) : 0,
      masteryBand: deriveMasteryBand(avg, attempts),
      lastActiveAt: r.last_active_at,
      classMemberships: membershipsMap.get(r.student_id) ?? []
    };
  });
}
async function getTeacherClassDetail(db2, teacherUserId, classId) {
  const cls = await assertClassOwnership(db2, teacherUserId, classId);
  const students = await loadEnrolledStudents(db2, teacherUserId, classId);
  return {
    classId: cls.class_id,
    name: cls.name,
    gradeLevel: cls.grade_level,
    subjectSlug: cls.subject_slug,
    permanentClassCode: cls.permanent_class_code,
    isJoinLocked: cls.is_join_locked,
    studentCount: students.length,
    createdAt: cls.created_at,
    students
  };
}
async function updateTeacherClass(db2, teacherUserId, classId, input) {
  const existing = await assertClassOwnership(db2, teacherUserId, classId);
  const nextName = input.name?.trim() ?? existing.name;
  const nextGrade = input.gradeLevel ?? existing.grade_level;
  const nextLocked = input.isJoinLocked ?? existing.is_join_locked;
  const res = await db2.query(
    `UPDATE classes c
     SET name = $1, grade_level = $2, is_join_locked = $3
     WHERE c.class_id = $4 AND c.teacher_user_id = $5
     RETURNING c.class_id, c.name, c.grade_level, c.subject_slug,
               c.permanent_class_code, c.is_join_locked, c.created_at,
               (SELECT COUNT(*) FROM class_enrollments ce WHERE ce.class_id = c.class_id AND ce.status = 'active') AS student_count`,
    [nextName, nextGrade, nextLocked, classId, teacherUserId]
  );
  const row = res.rows[0];
  if (!row) throw new AppError("ERR_NOT_FOUND", 404, "Sinif tap\u0131lmad\u0131.");
  return {
    classId: row.class_id,
    name: row.name,
    gradeLevel: row.grade_level,
    subjectSlug: row.subject_slug,
    permanentClassCode: row.permanent_class_code,
    isJoinLocked: row.is_join_locked,
    studentCount: Number(row.student_count),
    createdAt: row.created_at
  };
}
async function regenerateTeacherClassCode(db2, env2, teacherUserId, classId) {
  const existing = await assertClassOwnership(db2, teacherUserId, classId);
  let code = "";
  let codeHash = "";
  for (let attempt = 0; attempt < 8; attempt++) {
    code = generateClassCode(existing.grade_level);
    codeHash = hashInvitationCode(code, env2.INVITE_CODE_PEPPER);
    const collision = await db2.query(
      "SELECT class_id FROM classes WHERE permanent_class_code = $1 OR invite_code_hash = $2",
      [code, codeHash]
    );
    if (collision.rows.length === 0) break;
  }
  const res = await db2.query(
    `UPDATE classes c
     SET permanent_class_code = $1, invite_code_hash = $2, is_join_locked = FALSE
     WHERE c.class_id = $3 AND c.teacher_user_id = $4
     RETURNING c.class_id, c.name, c.grade_level, c.subject_slug,
               c.permanent_class_code, c.is_join_locked, c.created_at,
               (SELECT COUNT(*) FROM class_enrollments ce WHERE ce.class_id = c.class_id AND ce.status = 'active') AS student_count`,
    [code, codeHash, classId, teacherUserId]
  );
  const row = res.rows[0];
  if (!row) throw new AppError("ERR_NOT_FOUND", 404, "Sinif tap\u0131lmad\u0131.");
  return {
    classId: row.class_id,
    name: row.name,
    gradeLevel: row.grade_level,
    subjectSlug: row.subject_slug,
    permanentClassCode: row.permanent_class_code,
    isJoinLocked: row.is_join_locked,
    studentCount: Number(row.student_count),
    createdAt: row.created_at
  };
}
async function revokeTeacherClassCode(db2, teacherUserId, classId) {
  await assertClassOwnership(db2, teacherUserId, classId);
  const res = await db2.query(
    `UPDATE classes c
     SET invite_code_hash = NULL, is_join_locked = TRUE
     WHERE c.class_id = $1 AND c.teacher_user_id = $2
     RETURNING c.class_id, c.name, c.grade_level, c.subject_slug,
               c.permanent_class_code, c.is_join_locked, c.created_at,
               (SELECT COUNT(*) FROM class_enrollments ce WHERE ce.class_id = c.class_id AND ce.status = 'active') AS student_count`,
    [classId, teacherUserId]
  );
  const row = res.rows[0];
  if (!row) throw new AppError("ERR_NOT_FOUND", 404, "Sinif tap\u0131lmad\u0131.");
  return {
    classId: row.class_id,
    name: row.name,
    gradeLevel: row.grade_level,
    subjectSlug: row.subject_slug,
    permanentClassCode: row.permanent_class_code,
    isJoinLocked: row.is_join_locked,
    studentCount: Number(row.student_count),
    createdAt: row.created_at
  };
}
async function removeStudentFromTeacherClass(db2, teacherUserId, classId, studentId) {
  await assertClassOwnership(db2, teacherUserId, classId);
  const res = await db2.query(
    `UPDATE class_enrollments
     SET status = 'removed'
     WHERE class_id = $1 AND student_id = $2 AND status = 'active'
     RETURNING student_id`,
    [classId, studentId]
  );
  if (res.rows.length === 0) {
    throw new AppError("ERR_NOT_FOUND", 404, "Bu sinifd\u0259 bel\u0259 aktiv \u015Fagird tap\u0131lmad\u0131.");
  }
}
async function getTeacherStudentProfile(db2, teacherUserId, studentId) {
  const accessCheck = await db2.query(
    `SELECT sp.student_id, sp.display_name, sp.avatar_key, sp.grade_level, sp.student_tag,
            MIN(ce.joined_at) AS first_joined,
            COALESCE(SUM(stm.attempts_count), 0) AS total_attempts,
            AVG(stm.mastery_score) FILTER (WHERE stm.attempts_count >= 5) AS avg_mastery,
            MAX(stm.last_practiced_at) AS last_active_at
     FROM class_enrollments ce
     JOIN classes c ON c.class_id = ce.class_id
     JOIN student_profiles sp ON sp.student_id = ce.student_id
     LEFT JOIN student_topic_mastery stm ON stm.student_id = sp.student_id
     WHERE sp.student_id = $1
       AND ce.status = 'active'
       AND c.teacher_user_id = $2
       AND c.archived_at IS NULL
     GROUP BY sp.student_id`,
    [studentId, teacherUserId]
  );
  const row = accessCheck.rows[0];
  if (!row) {
    throw new AppError("ERR_FORBIDDEN", 403, "Bu \u015Fagird profilin\u0259 baxmaq icaz\u0259niz yoxdur.");
  }
  const memRes = await db2.query(
    `SELECT c.class_id, c.name, c.grade_level
     FROM class_enrollments ce
     JOIN classes c ON c.class_id = ce.class_id
     WHERE ce.student_id = $1 AND ce.status = 'active'
       AND c.teacher_user_id = $2 AND c.archived_at IS NULL
     ORDER BY c.name ASC`,
    [studentId, teacherUserId]
  );
  const attempts = Number(row.total_attempts);
  const avg = row.avg_mastery !== null ? Number(row.avg_mastery) : 0;
  return {
    studentId: row.student_id,
    nickname: row.display_name,
    avatarKey: row.avatar_key,
    gradeLevel: row.grade_level,
    studentTag: row.student_tag,
    joinedAt: row.first_joined,
    progressPercent: attempts >= 5 ? Math.round(avg * 100) : 0,
    masteryBand: deriveMasteryBand(avg, attempts),
    lastActiveAt: row.last_active_at,
    classMemberships: memRes.rows.map((m) => ({
      classId: m.class_id,
      name: m.name,
      gradeLevel: m.grade_level
    }))
  };
}
function mapRoomSummaryRow(r) {
  return {
    sessionId: r.session_id,
    title: r.title,
    classId: r.class_id,
    className: r.class_name,
    gameMode: r.game_skin,
    status: r.status,
    roomPin: r.room_pin,
    config: parseRoomConfig(r.config),
    participantsCount: Number(r.participants_count),
    startedAt: r.started_at,
    pausedAt: r.paused_at,
    finishedAt: r.finished_at,
    createdAt: r.created_at
  };
}
async function listTeacherRooms(db2, teacherUserId) {
  const res = await db2.query(
    `SELECT gs.session_id, gs.title, gs.class_id, c.name AS class_name,
            gs.game_skin, gs.status, gs.room_pin, gs.config,
            gs.started_at, gs.paused_at, gs.finished_at, gs.created_at,
            COUNT(gp.student_id) AS participants_count
     FROM game_sessions gs
     LEFT JOIN classes c ON c.class_id = gs.class_id
     LEFT JOIN game_participants gp ON gp.session_id = gs.session_id
     WHERE gs.host_teacher_id = $1 AND gs.mode = 'live_room'
     GROUP BY gs.session_id, c.name
     ORDER BY gs.created_at DESC`,
    [teacherUserId]
  );
  return res.rows.map(mapRoomSummaryRow);
}
async function createTeacherRoom(db2, teacherUserId, input, pinGenerator = generateRoomPin) {
  const cls = await assertClassOwnership(db2, teacherUserId, input.classId);
  const topicsRes = await db2.query(
    `SELECT topic_id, title_az
     FROM curriculum_topics
     WHERE topic_id = ANY($1::uuid[])`,
    [input.topicIds]
  );
  if (topicsRes.rows.length === 0) {
    throw new AppError("ERR_VALIDATION", 400, "Se\xE7ilmi\u015F m\xF6vzular tap\u0131lmad\u0131.");
  }
  const config = {
    gradeLevel: input.gradeLevel,
    topicIds: topicsRes.rows.map((t) => t.topic_id),
    topicTitlesAz: topicsRes.rows.map((t) => t.title_az),
    questionCount: input.questionCount,
    durationSec: input.durationSec
  };
  for (let attempt = 0; attempt < 12; attempt++) {
    const candidatePin = pinGenerator();
    try {
      const inserted = await db2.query(
        `INSERT INTO game_sessions
           (title, mode, game_skin, host_teacher_id, class_id, room_pin, status, config)
         VALUES ($1, 'live_room', $2, $3, $4, $5, 'WAITING', $6::jsonb)
         RETURNING session_id, title, class_id, game_skin, status, room_pin, config,
                   started_at, paused_at, finished_at, created_at`,
        [
          input.title.trim(),
          input.gameMode,
          teacherUserId,
          cls.class_id,
          candidatePin,
          JSON.stringify(config)
        ]
      );
      const row = inserted.rows[0];
      if (!row) throw new AppError("ERR_INTERNAL", 500);
      return {
        ...mapRoomSummaryRow({
          ...row,
          class_name: cls.name,
          participants_count: "0"
        }),
        participants: []
      };
    } catch (err) {
      if (isPgUniqueViolation2(err)) {
        continue;
      }
      throw err;
    }
  }
  throw new AppError(
    "ERR_CONFLICT",
    409,
    "Unikal 6 r\u0259q\u0259mli otaq P\u0130N kodu yarad\u0131la bilm\u0259di. Yenid\u0259n c\u0259hd edin."
  );
}
async function getTeacherRoomDetail(db2, teacherUserId, roomId) {
  const res = await db2.query(
    `SELECT gs.session_id, gs.host_teacher_id, gs.title, gs.class_id, c.name AS class_name,
            gs.game_skin, gs.status, gs.room_pin, gs.config,
            gs.started_at, gs.paused_at, gs.finished_at, gs.created_at
     FROM game_sessions gs
     LEFT JOIN classes c ON c.class_id = gs.class_id
     WHERE gs.session_id = $1 AND gs.mode = 'live_room'`,
    [roomId]
  );
  const room = res.rows[0];
  if (!room) {
    throw new AppError("ERR_NOT_FOUND", 404, "Oyun ota\u011F\u0131 tap\u0131lmad\u0131.");
  }
  if (room.host_teacher_id !== teacherUserId) {
    throw new AppError("ERR_FORBIDDEN", 403, "Bu oyun ota\u011F\u0131na giri\u015F icaz\u0259niz yoxdur.");
  }
  const partsRes = await db2.query(
    `SELECT sp.student_id, sp.display_name, sp.avatar_key,
            gp.game_score, gp.xp_awarded, gp.max_streak, gp.boss_questions_cleared
     FROM game_participants gp
     JOIN student_profiles sp ON sp.student_id = gp.student_id
     WHERE gp.session_id = $1
     ORDER BY gp.game_score DESC, sp.display_name ASC`,
    [roomId]
  );
  const participants = partsRes.rows.map((p) => ({
    studentId: p.student_id,
    nickname: p.display_name,
    avatarKey: p.avatar_key,
    gameScore: p.game_score,
    xpAwarded: p.xp_awarded,
    maxStreak: p.max_streak,
    bossQuestionsCleared: p.boss_questions_cleared
  }));
  return {
    ...mapRoomSummaryRow({
      ...room,
      participants_count: String(participants.length)
    }),
    participants
  };
}
async function transitionTeacherRoomStatus(db2, teacherUserId, roomId, nextStatus) {
  await db2.withTransaction(async (tx) => {
    const res = await tx.query(
      `SELECT session_id, host_teacher_id, status
       FROM game_sessions
       WHERE session_id = $1 AND mode = 'live_room'
       FOR UPDATE`,
      [roomId]
    );
    const row = res.rows[0];
    if (!row) {
      throw new AppError("ERR_NOT_FOUND", 404, "Oyun ota\u011F\u0131 tap\u0131lmad\u0131.");
    }
    if (row.host_teacher_id !== teacherUserId) {
      throw new AppError("ERR_FORBIDDEN", 403, "Bu ota\u011F\u0131 idar\u0259 etm\u0259k icaz\u0259niz yoxdur.");
    }
    const allowedNext = VALID_ROOM_TRANSITIONS[row.status];
    if (!allowedNext.includes(nextStatus)) {
      throw new AppError(
        "ERR_CONFLICT",
        409,
        `Otaq v\u0259ziyy\u0259ti "${row.status}" hal\u0131ndan "${nextStatus}" hal\u0131na ke\xE7iril\u0259 bilm\u0259z.`
      );
    }
    if (nextStatus === "STARTING") {
      await tx.query(`UPDATE game_sessions SET status = 'STARTING' WHERE session_id = $1`, [
        roomId
      ]);
    } else if (nextStatus === "ACTIVE") {
      await tx.query(
        `UPDATE game_sessions
         SET status = 'ACTIVE',
             started_at = COALESCE(started_at, NOW()),
             paused_at = NULL
         WHERE session_id = $1`,
        [roomId]
      );
    } else if (nextStatus === "PAUSED") {
      await tx.query(
        `UPDATE game_sessions SET status = 'PAUSED', paused_at = NOW() WHERE session_id = $1`,
        [roomId]
      );
    } else if (nextStatus === "FINISHED") {
      await tx.query(
        `UPDATE game_sessions
         SET status = 'FINISHED',
             room_pin = NULL,
             finished_at = NOW(),
             ended_at = NOW()
         WHERE session_id = $1`,
        [roomId]
      );
    }
  });
  return getTeacherRoomDetail(db2, teacherUserId, roomId);
}
async function getTeacherDashboardOverview(db2, teacherUserId) {
  const classesRes = await db2.query(
    `SELECT c.class_id, c.name, c.grade_level,
            COUNT(DISTINCT ce.student_id) FILTER (WHERE ce.status = 'active') AS student_count,
            AVG(stm.mastery_score) FILTER (WHERE stm.attempts_count >= 5) AS avg_mastery,
            COUNT(stm.student_id) FILTER (WHERE stm.attempts_count >= 5) AS sufficient_count
     FROM classes c
     LEFT JOIN class_enrollments ce ON ce.class_id = c.class_id
     LEFT JOIN student_topic_mastery stm ON stm.student_id = ce.student_id AND ce.status = 'active'
     WHERE c.teacher_user_id = $1 AND c.archived_at IS NULL
     GROUP BY c.class_id
     ORDER BY c.created_at DESC`,
    [teacherUserId]
  );
  const distinctStudentsRes = await db2.query(
    `SELECT COUNT(DISTINCT ce.student_id) AS total
     FROM class_enrollments ce
     JOIN classes c ON c.class_id = ce.class_id
     WHERE c.teacher_user_id = $1 AND ce.status = 'active' AND c.archived_at IS NULL`,
    [teacherUserId]
  );
  const allRooms = await listTeacherRooms(db2, teacherUserId);
  const activeRoomsCount = allRooms.filter((r) => r.status !== "FINISHED").length;
  let hasDemoIndicators = false;
  const classPerformance = classesRes.rows.map((r) => {
    const hasReal = Number(r.sufficient_count) > 0 && r.avg_mastery !== null;
    if (!hasReal) hasDemoIndicators = true;
    return {
      classId: r.class_id,
      name: r.name,
      gradeLevel: r.grade_level,
      studentCount: Number(r.student_count),
      averageMasteryPercent: hasReal ? Math.round(Number(r.avg_mastery) * 100) : 0,
      isDemoPlaceholder: !hasReal
    };
  });
  const attentionRes = await db2.query(
    `SELECT ct.standard_code, ct.title_az, ct.grade_level,
            AVG(stm.mastery_score) AS avg_mastery,
            COUNT(*) FILTER (WHERE stm.mastery_band = 'needs_support') AS support_count
     FROM student_topic_mastery stm
     JOIN curriculum_topics ct ON ct.topic_id = stm.topic_id
     JOIN class_enrollments ce ON ce.student_id = stm.student_id AND ce.status = 'active'
     JOIN classes c ON c.class_id = ce.class_id
     WHERE c.teacher_user_id = $1
       AND c.archived_at IS NULL
       AND stm.attempts_count >= 5
     GROUP BY ct.topic_id
     HAVING AVG(stm.mastery_score) < 0.70
     ORDER BY AVG(stm.mastery_score) ASC
     LIMIT 4`,
    [teacherUserId]
  );
  const topicsRequiringAttention = attentionRes.rows.length > 0 ? attentionRes.rows.map((t) => ({
    topicCode: t.standard_code,
    titleAz: t.title_az,
    gradeLevel: t.grade_level,
    averageMasteryPercent: Math.round(Number(t.avg_mastery) * 100),
    studentsNeedingSupport: Number(t.support_count),
    isDemoPlaceholder: false
  })) : (() => {
    hasDemoIndicators = true;
    return [
      {
        topicCode: "AZ-MATH-G6-U2-T3",
        titleAz: "M\xFCxt\u0259lif m\u0259xr\u0259cli k\u0259srl\u0259rin toplanmas\u0131",
        gradeLevel: 6,
        averageMasteryPercent: 48,
        studentsNeedingSupport: 0,
        isDemoPlaceholder: true
      },
      {
        topicCode: "AZ-MATH-G7-U3-T1",
        titleAz: "Bir d\u0259yi\u015F\u0259nli x\u0259tti t\u0259nlikl\u0259r",
        gradeLevel: 7,
        averageMasteryPercent: 56,
        studentsNeedingSupport: 0,
        isDemoPlaceholder: true
      }
    ];
  })();
  return {
    totalClasses: classesRes.rows.length,
    totalStudents: Number(distinctStudentsRes.rows[0]?.total ?? 0),
    activeRoomsCount,
    recentSessions: allRooms.slice(0, 5),
    classPerformance,
    topicsRequiringAttention,
    hasDemoIndicators
  };
}

// src/app.ts
var uuidParamSchema = z3.string().uuid("D\xFCzg\xFCn identifikator g\xF6st\u0259rilm\u0259yib.");
async function buildApp({ env: env2, db: db2 }) {
  const isProd = env2.NODE_ENV === "production";
  const app2 = Fastify({
    logger: {
      level: env2.LOG_LEVEL,
      redact: [
        "req.headers.authorization",
        "req.headers.cookie",
        'res.headers["set-cookie"]',
        "req.body.password",
        "req.body.confirmPassword",
        "req.body.invitationCode",
        "req.body.classCode",
        "req.body.refreshToken"
      ]
    }
  });
  await app2.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'none'"],
        frameAncestors: ["'none'"]
      }
    }
  });
  await app2.register(cors, {
    origin: env2.CORS_ORIGINS,
    credentials: true
  });
  await app2.register(cookie);
  await app2.register(rateLimit, {
    global: false,
    max: 60,
    timeWindow: "1 minute"
  });
  registerErrorHandler(app2);
  app2.get("/api/v1/health", async (_request, reply) => {
    const dbReachable = await db2.ping();
    const health = {
      service: "eduquest-api",
      status: dbReachable ? "healthy" : "degraded",
      version: "0.2.0",
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      database: dbReachable ? "connected" : "disconnected",
      environment: env2.NODE_ENV
    };
    const response = {
      ok: true,
      data: health
    };
    return reply.status(200).send(response);
  });
  const authRateLimit = {
    max: env2.NODE_ENV === "test" ? 200 : 12,
    timeWindow: "15 minutes"
  };
  app2.post(
    "/api/v1/auth/register/parent",
    { config: { rateLimit: authRateLimit } },
    async (request, reply) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const parsed = registerParentSchema.parse(request.body);
      const bundle = await registerParentAccount(db2, env2, parsed);
      setAuthCookies(reply, bundle.accessToken, bundle.rawRefreshToken, isProd);
      const response = {
        ok: true,
        data: { user: bundle.user }
      };
      return reply.status(201).send(response);
    }
  );
  app2.post(
    "/api/v1/auth/register/teacher",
    { config: { rateLimit: authRateLimit } },
    async (request, reply) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const parsed = registerTeacherSchema.parse(request.body);
      const bundle = await registerTeacherAccount(db2, env2, parsed);
      setAuthCookies(reply, bundle.accessToken, bundle.rawRefreshToken, isProd);
      const response = {
        ok: true,
        data: { user: bundle.user }
      };
      return reply.status(201).send(response);
    }
  );
  app2.post(
    "/api/v1/auth/register/student",
    { config: { rateLimit: authRateLimit } },
    async (request, reply) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const parsed = registerStudentSchema.parse(request.body);
      const bundle = await registerStudentAccount(db2, env2, parsed);
      setAuthCookies(reply, bundle.accessToken, bundle.rawRefreshToken, isProd);
      const response = {
        ok: true,
        data: { user: bundle.user }
      };
      return reply.status(201).send(response);
    }
  );
  app2.post(
    "/api/v1/auth/invitations/validate",
    {
      config: { rateLimit: { max: env2.NODE_ENV === "test" ? 200 : 25, timeWindow: "15 minutes" } }
    },
    async (request) => {
      const parsed = validateInvitationCodeSchema.parse(request.body);
      const result = await validateInvitationCode(db2, env2, parsed.invitationCode);
      return { ok: true, data: result };
    }
  );
  app2.post(
    "/api/v1/auth/login",
    { config: { rateLimit: authRateLimit } },
    async (request, reply) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const parsed = loginSchema.parse(request.body);
      const bundle = await loginWithEmailPassword(db2, env2, parsed.email, parsed.password);
      setAuthCookies(reply, bundle.accessToken, bundle.rawRefreshToken, isProd);
      const response = {
        ok: true,
        data: { user: bundle.user }
      };
      return reply.status(200).send(response);
    }
  );
  app2.post("/api/v1/auth/token/refresh", async (request, reply) => {
    assertCsrfHeaders(request, env2.CORS_ORIGINS);
    const rawRefresh = request.cookies[REFRESH_COOKIE_NAME];
    if (!rawRefresh) {
      throw new AppError("ERR_UNAUTHORIZED", 401);
    }
    const oldHash = hashRefreshToken(rawRefresh);
    const nextRawRefresh = generateOpaqueRefreshToken();
    const nextHash = hashRefreshToken(nextRawRefresh);
    const nextExpiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_SEC * 1e3).toISOString();
    const rotated = await db2.withTransaction(async (tx) => {
      const found = await tx.query(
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
      throw new AppError("ERR_UNAUTHORIZED", 401);
    }
    const accessToken = await signAccessToken(
      {
        sub: rotated.row.principal_id,
        principalType: rotated.row.principal_type,
        role: rotated.row.role,
        sessionId: rotated.row.session_id
      },
      env2.JWT_SECRET
    );
    setAuthCookies(reply, accessToken, nextRawRefresh, isProd);
    return { ok: true, data: { user: rotated.user } };
  });
  app2.post("/api/v1/auth/logout", async (request, reply) => {
    assertCsrfHeaders(request, env2.CORS_ORIGINS);
    const rawRefresh = request.cookies[REFRESH_COOKIE_NAME];
    if (rawRefresh) {
      const tokenHash = hashRefreshToken(rawRefresh);
      await db2.query(
        `UPDATE auth_sessions
         SET revoked_at = NOW()
         WHERE refresh_token_hash = $1 AND revoked_at IS NULL`,
        [tokenHash]
      );
    }
    clearAuthCookies(reply, isProd);
    return { ok: true, data: { loggedOut: true } };
  });
  app2.get("/api/v1/auth/me", { preHandler: requireAuth(env2.JWT_SECRET, db2) }, async (request) => {
    const actor = request.authActor;
    if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
    const user = await loadAuthUserById(db2, actor.sub);
    if (!user) {
      throw new AppError("ERR_UNAUTHORIZED", 401);
    }
    return { ok: true, data: { user } };
  });
  app2.post(
    "/api/v1/parent/invitations",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["parent"]) },
    async (request, reply) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const parsed = createParentInvitationSchema.parse(request.body);
      const created = await createParentInvitation(
        db2,
        env2,
        actor.sub,
        parsed.intendedGrade,
        parsed.labelHint
      );
      return reply.status(201).send({ ok: true, data: created });
    }
  );
  app2.get(
    "/api/v1/parent/invitations",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["parent"]) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const items = await listParentInvitations(db2, actor.sub);
      return { ok: true, data: items };
    }
  );
  app2.post(
    "/api/v1/parent/invitations/:inviteId/revoke",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["parent"]) },
    async (request) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const { inviteId } = z3.object({ inviteId: uuidParamSchema }).parse(request.params);
      await revokeParentInvitation(db2, actor.sub, inviteId);
      return { ok: true, data: { revoked: true } };
    }
  );
  app2.get(
    "/api/v1/parent/children",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["parent"]) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const children = await listParentChildren(db2, actor.sub);
      return { ok: true, data: children };
    }
  );
  app2.get(
    "/api/v1/curriculum/topics",
    { preHandler: requireAuth(env2.JWT_SECRET, db2) },
    async (request) => {
      const { grade } = z3.object({ grade: z3.coerce.number().int().min(5).max(11).optional() }).parse(request.query);
      const topics = await listCurriculumTopics(db2, grade);
      return { ok: true, data: topics };
    }
  );
  app2.get(
    "/api/v1/teacher/dashboard",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const overview = await getTeacherDashboardOverview(db2, actor.sub);
      return { ok: true, data: overview };
    }
  );
  app2.get(
    "/api/v1/teacher/classes",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const classes = await listTeacherClasses(db2, actor.sub);
      return { ok: true, data: classes };
    }
  );
  app2.post(
    "/api/v1/teacher/classes",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request, reply) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const parsed = createClassSchema.parse(request.body);
      const created = await createTeacherClass(db2, env2, actor.sub, parsed.name, parsed.gradeLevel);
      return reply.status(201).send({ ok: true, data: created });
    }
  );
  app2.get(
    "/api/v1/teacher/classes/:classId",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const { classId } = z3.object({ classId: uuidParamSchema }).parse(request.params);
      const detail = await getTeacherClassDetail(db2, actor.sub, classId);
      return { ok: true, data: detail };
    }
  );
  app2.patch(
    "/api/v1/teacher/classes/:classId",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const { classId } = z3.object({ classId: uuidParamSchema }).parse(request.params);
      const parsed = updateClassSchema.parse(request.body);
      const updated = await updateTeacherClass(db2, actor.sub, classId, parsed);
      return { ok: true, data: updated };
    }
  );
  app2.post(
    "/api/v1/teacher/classes/:classId/code/regenerate",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const { classId } = z3.object({ classId: uuidParamSchema }).parse(request.params);
      const updated = await regenerateTeacherClassCode(db2, env2, actor.sub, classId);
      return { ok: true, data: updated };
    }
  );
  app2.post(
    "/api/v1/teacher/classes/:classId/code/revoke",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const { classId } = z3.object({ classId: uuidParamSchema }).parse(request.params);
      const updated = await revokeTeacherClassCode(db2, actor.sub, classId);
      return { ok: true, data: updated };
    }
  );
  app2.delete(
    "/api/v1/teacher/classes/:classId/students/:studentId",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const { classId, studentId } = z3.object({ classId: uuidParamSchema, studentId: uuidParamSchema }).parse(request.params);
      await removeStudentFromTeacherClass(db2, actor.sub, classId, studentId);
      return { ok: true, data: { removed: true } };
    }
  );
  app2.get(
    "/api/v1/teacher/students/:studentId",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const { studentId } = z3.object({ studentId: uuidParamSchema }).parse(request.params);
      const profile = await getTeacherStudentProfile(db2, actor.sub, studentId);
      return { ok: true, data: profile };
    }
  );
  app2.get(
    "/api/v1/teacher/rooms",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const rooms = await listTeacherRooms(db2, actor.sub);
      return { ok: true, data: rooms };
    }
  );
  app2.post(
    "/api/v1/teacher/rooms",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request, reply) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const parsed = createRoomSchema.parse(request.body);
      const created = await createTeacherRoom(db2, actor.sub, parsed);
      return reply.status(201).send({ ok: true, data: created });
    }
  );
  app2.get(
    "/api/v1/teacher/rooms/:roomId",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const { roomId } = z3.object({ roomId: uuidParamSchema }).parse(request.params);
      const detail = await getTeacherRoomDetail(db2, actor.sub, roomId);
      return { ok: true, data: detail };
    }
  );
  app2.post(
    "/api/v1/teacher/rooms/:roomId/transition",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const { roomId } = z3.object({ roomId: uuidParamSchema }).parse(request.params);
      const { nextStatus } = transitionRoomStatusSchema.parse(request.body);
      const updated = await transitionTeacherRoomStatus(db2, actor.sub, roomId, nextStatus);
      return { ok: true, data: updated };
    }
  );
  app2.get(
    "/api/v1/student/profile",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["student"]) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const profile = await getStudentSelfProfile(db2, actor.sub);
      return { ok: true, data: profile };
    }
  );
  app2.post(
    "/api/v1/student/enroll",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["student"]) },
    async (request) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const parsed = studentEnrollClassSchema.parse(request.body);
      const profile = await enrollExistingStudentByClassCode(db2, env2, actor.sub, parsed.classCode);
      return { ok: true, data: profile };
    }
  );
  return app2;
}

// src/config/env.ts
import crypto3 from "node:crypto";
import { z as z4 } from "zod";
var envSchema = z4.object({
  NODE_ENV: z4.enum(["development", "test", "production"]).default("development"),
  API_HOST: z4.string().default("0.0.0.0"),
  API_PORT: z4.coerce.number().int().min(1).max(65535).default(4e3),
  CORS_ORIGIN: z4.string().default("http://localhost:5173"),
  DATABASE_URL: z4.string().optional(),
  REDIS_URL: z4.string().optional(),
  USE_EMBEDDED_PG: z4.enum(["true", "false"]).optional().transform((v) => v === "true"),
  JWT_SECRET: z4.string().min(32).optional(),
  INVITE_CODE_PEPPER: z4.string().min(32).optional(),
  PIN_PEPPER: z4.string().min(32).optional(),
  LOG_LEVEL: z4.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).optional()
});
var ephemeralJwtSecret = crypto3.randomBytes(32).toString("hex");
var ephemeralInvitePepper = crypto3.randomBytes(32).toString("hex");
var ephemeralPinPepper = crypto3.randomBytes(32).toString("hex");
function loadEnv(raw = process.env) {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`M\xFChit d\u0259yi\u015F\u0259nl\u0259ri (ENV) etibars\u0131zd\u0131r: ${issues}`);
  }
  const data = parsed.data;
  if (data.NODE_ENV === "production") {
    if (!data.DATABASE_URL || data.USE_EMBEDDED_PG) {
      throw new Error("Production m\xFChitind\u0259 xarici DATABASE_URL m\xFCtl\u0259q t\u0259yin edilm\u0259lidir.");
    }
    if (!data.JWT_SECRET || !data.INVITE_CODE_PEPPER) {
      throw new Error(
        "Production m\xFChitind\u0259 32+ simvollu JWT_SECRET v\u0259 INVITE_CODE_PEPPER t\u0259l\u0259b olunur."
      );
    }
  }
  const corsOrigins = data.CORS_ORIGIN.split(",").map((origin) => origin.trim()).filter(Boolean);
  return {
    NODE_ENV: data.NODE_ENV,
    API_HOST: data.API_HOST,
    API_PORT: data.API_PORT,
    CORS_ORIGINS: corsOrigins.length > 0 ? corsOrigins : ["http://localhost:5173"],
    DATABASE_URL: data.DATABASE_URL,
    REDIS_URL: data.REDIS_URL,
    USE_EMBEDDED_PG: data.USE_EMBEDDED_PG ?? false,
    JWT_SECRET: data.JWT_SECRET ?? ephemeralJwtSecret,
    INVITE_CODE_PEPPER: data.INVITE_CODE_PEPPER ?? ephemeralInvitePepper,
    PIN_PEPPER: data.PIN_PEPPER ?? ephemeralPinPepper,
    LOG_LEVEL: data.LOG_LEVEL ?? (data.NODE_ENV === "test" ? "silent" : "info")
  };
}

// src/db/client.ts
import pg from "pg";
function createPgPoolAdapter(connectionString, onPoolError) {
  const pool = new pg.Pool({
    connectionString,
    max: process.env.VERCEL ? 5 : 15,
    idleTimeoutMillis: 3e4,
    connectionTimeoutMillis: 5e3,
    statement_timeout: 15e3,
    query_timeout: 15e3
  });
  pool.on("error", (err) => {
    if (onPoolError) {
      onPoolError(err);
    } else {
      console.error("Unexpected idle PostgreSQL pool client error:", err.message);
    }
  });
  return {
    kind: "pg-pool",
    async query(sql, params) {
      const res = await pool.query(sql, params);
      return { rows: res.rows };
    },
    async execMultiStatement(sql) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query(sql);
        await client.query("COMMIT");
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      } finally {
        client.release();
      }
    },
    async withTransaction(fn) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const tx = {
          async query(sql, params) {
            const res = await client.query(sql, params);
            return { rows: res.rows };
          },
          async execMultiStatement(sql) {
            await client.query(sql);
          }
        };
        const result = await fn(tx);
        await client.query("COMMIT");
        return result;
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      } finally {
        client.release();
      }
    },
    async ping() {
      try {
        await pool.query("SELECT 1");
        return true;
      } catch {
        return false;
      }
    },
    async close() {
      await pool.end();
    }
  };
}

// src/index.ts
var env = loadEnv();
if (!env.DATABASE_URL) {
  throw new Error("DATABASE_URL t\u0259yin edilm\u0259yib. Vercel Environment Variables b\xF6lm\u0259sind\u0259 \u0259lav\u0259 edin.");
}
var db = createPgPoolAdapter(env.DATABASE_URL);
var app = await buildApp({ env, db });
await app.ready();
var index_default = app;
export {
  index_default as default
};
