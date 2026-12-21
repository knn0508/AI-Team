import crypto from 'node:crypto';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_HOST: z.string().default('0.0.0.0'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  DATABASE_URL: z.string().optional(),
  REDIS_URL: z.string().optional(),
  USE_EMBEDDED_PG: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  ENABLE_DEMO_AUTH: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  JWT_SECRET: z.string().min(32).optional(),
  PIN_PEPPER: z.string().min(32).optional(),
  OTP_PEPPER: z.string().min(32).optional(),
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
  ENABLE_DEMO_AUTH: boolean;
  JWT_SECRET: string;
  PIN_PEPPER: string;
  OTP_PEPPER: string;
  LOG_LEVEL: 'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace' | 'silent';
}

const ephemeralJwtSecret = crypto.randomBytes(32).toString('hex');
const ephemeralPinPepper = crypto.randomBytes(32).toString('hex');
const ephemeralOtpPepper = crypto.randomBytes(32).toString('hex');

export function loadEnv(raw: NodeJS.ProcessEnv = process.env): {
  NODE_ENV: 'development' | 'test' | 'production';
  API_HOST: string;
  API_PORT: number;
  CORS_ORIGINS: string[];
  DATABASE_URL?: string;
  REDIS_URL?: string;
  USE_EMBEDDED_PG: boolean;
  ENABLE_DEMO_AUTH: boolean;
  JWT_SECRET: string;
  PIN_PEPPER: string;
  OTP_PEPPER: string;
  LOG_LEVEL: 'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace' | 'silent';
} {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Mühit dəyişənləri (ENV) etibarsızdır: ${issues}`);
  }

  const data = parsed.data;
  if (data.NODE_ENV === 'production') {
    if (!data.DATABASE_URL || data.USE_EMBEDDED_PG) {
      throw new Error('Production mühitində xarici DATABASE_URL mütləq təyin edilməlidir.');
    }
    if (!data.JWT_SECRET || !data.PIN_PEPPER || !data.OTP_PEPPER) {
      throw new Error(
        'Production mühitində 32+ simvollu JWT_SECRET, PIN_PEPPER və OTP_PEPPER tələb olunur.'
      );
    }
    if (data.ENABLE_DEMO_AUTH) {
      throw new Error('Production mühitində ENABLE_DEMO_AUTH aktiv edilə bilməz.');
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
    DATABASE_URL: data.DATABASE_URL,
    REDIS_URL: data.REDIS_URL,
    USE_EMBEDDED_PG: data.USE_EMBEDDED_PG ?? false,
    ENABLE_DEMO_AUTH: data.ENABLE_DEMO_AUTH ?? false,
    JWT_SECRET: data.JWT_SECRET ?? ephemeralJwtSecret,
    PIN_PEPPER: data.PIN_PEPPER ?? ephemeralPinPepper,
    OTP_PEPPER: data.OTP_PEPPER ?? ephemeralOtpPepper,
    LOG_LEVEL: data.LOG_LEVEL ?? (data.NODE_ENV === 'test' ? 'silent' : 'info'),
  };
}

export type LoadedAppEnv = ReturnType<typeof loadEnv>;
