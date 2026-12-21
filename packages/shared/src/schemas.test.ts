import { describe, expect, it } from 'vitest';
import {
  adultOtpRequestSchema,
  createClassSchema,
  roomPinJoinSchema,
  studentEnrollClassSchema,
  studentJoinByCodeSchema,
  studentLoginSchema,
} from './schemas.js';

describe('@eduquest/shared Azerbaijani validation schemas', () => {
  it('accepts valid +994 mobile numbers and emails for adult OTP login', () => {
    expect(
      adultOtpRequestSchema.safeParse({ contact: '+994501234567', role: 'teacher' }).success
    ).toBe(true);
    expect(
      adultOtpRequestSchema.safeParse({ contact: 'muellim@eduquest.az', role: 'parent' }).success
    ).toBe(true);
    expect(
      adultOtpRequestSchema.safeParse({ contact: '+15551234567', role: 'teacher' }).success
    ).toBe(false);
  });

  it('accepts BOTH one-time 6-digit parent codes and permanent teacher class codes for student activation', () => {
    const parentSixDigit = studentJoinByCodeSchema.safeParse({
      joinCode: '482910',
      displayName: 'Şəbnəm Ə.',
      pin: '2580',
    });
    expect(parentSixDigit.success).toBe(true);

    const teacherClassCode = studentJoinByCodeSchema.safeParse({
      joinCode: 'ryz-6a92',
      displayName: 'Murad M.',
      pin: '1470',
    });
    expect(teacherClassCode.success).toBe(true);
    if (teacherClassCode.success) {
      expect(teacherClassCode.data.joinCode).toBe('RYZ-6A92');
    }

    // Rejects independent registration without a code or invalid code format
    expect(
      studentJoinByCodeSchema.safeParse({
        joinCode: '',
        displayName: 'Murad',
        pin: '1470',
      }).success
    ).toBe(false);
  });

  it('separates existing-student class enrollment from new account creation', () => {
    expect(studentEnrollClassSchema.safeParse({ classCode: 'ryz-7b41' }).success).toBe(true);
    expect(studentEnrollClassSchema.safeParse({ classCode: '482910' }).success).toBe(false);
  });

  it('validates Azerbaijani student tags, 6-digit live room PINs, and grade 5-11 bounds', () => {
    expect(studentLoginSchema.safeParse({ studentTag: 'şımşək-1904', pin: '1470' }).success).toBe(
      true
    );
    expect(roomPinJoinSchema.safeParse({ roomPin: '482910' }).success).toBe(true);
    expect(roomPinJoinSchema.safeParse({ roomPin: '4829' }).success).toBe(false);
    expect(createClassSchema.safeParse({ name: '6A Riyaziyyat', gradeLevel: 6 }).success).toBe(
      true
    );
    expect(createClassSchema.safeParse({ name: '3A İbtidai', gradeLevel: 3 }).success).toBe(false);
  });
});
