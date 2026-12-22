import crypto from 'node:crypto';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_HOST: z.string().default('0.0.0.0'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  DATABASE_URL: z.string().optional(),
  POSTGRES_URL: z.string().optional(),
  POSTGRES_URL_NON_POOLING: z.string().optional(),
  POSTGRES_PRISMA_URL: z.string().optional(),
  REDIS_URL: z.string().optional(),
  USE_EMBEDDED_PG: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  JWT_SECRET: z.string().min(32).optional(),
  INVITE_CODE_PEPPER: z.string().min(32).optional(),
  PIN_PEPPER: z.string().min(32).optional(),
  AI_PROVIDER: z.enum(['none', 'openai', 'gemini', 'anthropic']).default('none'),
  AI_API_KEY: z.string().optional(),
  AI_MODEL: z.string().optional(),
  AI_REQUEST_TIMEOUT: z.coerce.number().int().min(1000).max(120000).default(25000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).optional(),
});

export interface AppEnv {
  NODE_ENV: 'development' | 'test' | 'production';
  API_HOST: string;
  API_PORT: number;
  CORS_ORIGINS: string[];
  DATABASE_URL?: string;
  REDIS_URL?: string;
  USE_EMBEDDED_PG: boolean;
  JWT_SECRET: string;
  INVITE_CODE_PEPPER: string;
  PIN_PEPPER: string;
  AI_PROVIDER: 'none' | 'openai' | 'gemini' | 'anthropic';
  AI_API_KEY?: string;
  AI_MODEL?: string;
  AI_REQUEST_TIMEOUT: number;
  LOG_LEVEL: 'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace' | 'silent';
}

const ephemeralJwtSecret = crypto.randomBytes(32).toString('hex');
const ephemeralInvitePepper = crypto.randomBytes(32).toString('hex');
const ephemeralPinPepper = crypto.randomBytes(32).toString('hex');

export function loadEnv(raw: NodeJS.ProcessEnv = process.env): AppEnv {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Mühit dəyişənləri (ENV) etibarsızdır: ${issues}`);
  }

  const data = parsed.data;
  const databaseUrl =
    data.DATABASE_URL?.trim() ||
    data.POSTGRES_URL?.trim() ||
    data.POSTGRES_URL_NON_POOLING?.trim() ||
    data.POSTGRES_PRISMA_URL?.trim() ||
    undefined;

  if (data.NODE_ENV === 'production') {
    if (!databaseUrl || data.USE_EMBEDDED_PG) {
      throw new Error('Production mühitində xarici DATABASE_URL mütləq təyin edilməlidir.');
    }
    if (!data.JWT_SECRET || !data.INVITE_CODE_PEPPER) {
      throw new Error(
        'Production mühitində 32+ simvollu JWT_SECRET və INVITE_CODE_PEPPER tələb olunur.'
      );
    }
  }

  const corsOrigins = data.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    NODE_ENV: data.NODE_ENV,
    API_HOST: data.API_HOST,
    API_PORT: data.API_PORT,
    CORS_ORIGINS: corsOrigins.length > 0 ? corsOrigins : ['http://localhost:5173'],
    DATABASE_URL: databaseUrl,
    REDIS_URL: data.REDIS_URL,
    USE_EMBEDDED_PG: data.USE_EMBEDDED_PG ?? false,
    JWT_SECRET: data.JWT_SECRET ?? ephemeralJwtSecret,
    INVITE_CODE_PEPPER: data.INVITE_CODE_PEPPER ?? ephemeralInvitePepper,
    PIN_PEPPER: data.PIN_PEPPER ?? ephemeralPinPepper,
    AI_PROVIDER: data.AI_PROVIDER,
    AI_API_KEY: data.AI_API_KEY,
    AI_MODEL: data.AI_MODEL,
    AI_REQUEST_TIMEOUT: data.AI_REQUEST_TIMEOUT,
    LOG_LEVEL: data.LOG_LEVEL ?? (data.NODE_ENV === 'test' ? 'silent' : 'info'),
  };
}

export type LoadedAppEnv = AppEnv;
