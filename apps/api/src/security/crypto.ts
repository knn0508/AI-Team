import crypto from 'node:crypto';
import { hash as argon2Hash, verify as argon2Verify } from '@node-rs/argon2';

const ARGON2ID_OPTIONS = {
  algorithm: 2, // Argon2id (avoids ambient const enum under isolatedModules)
  memoryCost: 19_456, // 19 MiB per OWASP recommendation
  timeCost: 2,
  parallelism: 1,
} as const;

function prePepperPin(studentId: string, pin: string, pinPepper: string): string {
  return crypto.createHmac('sha256', pinPepper).update(`${studentId}:${pin}`).digest('hex');
}

export async function hashStudentPin(
  studentId: string,
  pin: string,
  pinPepper: string
): Promise<string> {
  const peppered = prePepperPin(studentId, pin, pinPepper);
  return argon2Hash(peppered, ARGON2ID_OPTIONS);
}

export async function verifyStudentPin(
  studentId: string,
  pin: string,
  storedHash: string,
  pinPepper: string
): Promise<boolean> {
  const peppered = prePepperPin(studentId, pin, pinPepper);
  return argon2Verify(storedHash, peppered);
}

export function hashScopedCode(scope: string, code: string, otpPepper: string): string {
  return crypto.createHmac('sha256', otpPepper).update(`${scope}:${code}`).digest('hex');
}

export function verifyScopedCode(
  scope: string,
  candidateCode: string,
  expectedHex: string,
  otpPepper: string
): boolean {
  const candidateHex = hashScopedCode(scope, candidateCode, otpPepper);
  const a = Buffer.from(candidateHex, 'hex');
  const b = Buffer.from(expectedHex, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function hashRefreshToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function generateOpaqueRefreshToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}
