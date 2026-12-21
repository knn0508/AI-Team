import { describe, expect, it } from 'vitest';
import { VALID_ROOM_TRANSITIONS } from './roles.js';
import {
  createClassSchema,
  createParentInvitationSchema,
  createRoomSchema,
  loginSchema,
  registerParentSchema,
  registerStudentSchema,
  registerTeacherSchema,
  transitionRoomStatusSchema,
  updateClassSchema,
} from './schemas.js';

describe('@eduquest/shared Phase 2 Auth & Onboarding Schemas', () => {
  it('validates parent registration with email, strong password, confirmation, and terms', () => {
    expect(
      registerParentSchema.safeParse({
        email: 'Parent@Example.AZ',
        password: 'StrongPassword1',
        confirmPassword: 'StrongPassword1',
        acceptedTerms: true,
      }).success
    ).toBe(true);

    // Weak password rejected
    expect(
      registerParentSchema.safeParse({
        email: 'parent@example.az',
        password: 'short',
        confirmPassword: 'short',
        acceptedTerms: true,
      }).success
    ).toBe(false);

    // Password mismatch rejected
    expect(
      registerParentSchema.safeParse({
        email: 'parent@example.az',
        password: 'StrongPassword1',
        confirmPassword: 'StrongPassword2',
        acceptedTerms: true,
      }).success
    ).toBe(false);

    // Missing terms rejected
    expect(
      registerParentSchema.safeParse({
        email: 'parent@example.az',
        password: 'StrongPassword1',
        confirmPassword: 'StrongPassword1',
        acceptedTerms: false,
      }).success
    ).toBe(false);
  });

  it('validates teacher registration requiring full name in Azerbaijani alphabet', () => {
    expect(
      registerTeacherSchema.safeParse({
        fullName: 'Rəşad Hüseynov',
        email: 'muellim@mekteb.edu.az',
        password: 'TeacherPassword1',
        confirmPassword: 'TeacherPassword1',
        acceptedTerms: true,
      }).success
    ).toBe(true);

    expect(
      registerTeacherSchema.safeParse({
        fullName: '',
        email: 'muellim@mekteb.edu.az',
        password: 'TeacherPassword1',
        confirmPassword: 'TeacherPassword1',
        acceptedTerms: true,
      }).success
    ).toBe(false);
  });

  it('enforces mandatory invitation code on student registration and supports email+password login without code', () => {
    expect(
      registerStudentSchema.safeParse({
        nickname: 'Aylin',
        email: 'aylin@example.az',
        password: 'StudentPassword1',
        confirmPassword: 'StudentPassword1',
        invitationCode: 'K7M4P9X2',
      }).success
    ).toBe(true);

    // Missing invitation code rejected
    expect(
      registerStudentSchema.safeParse({
        nickname: 'Aylin',
        email: 'aylin@example.az',
        password: 'StudentPassword1',
        confirmPassword: 'StudentPassword1',
        invitationCode: '',
      }).success
    ).toBe(false);

    // Student login requires only email + password
    expect(
      loginSchema.safeParse({
        email: 'aylin@example.az',
        password: 'StudentPassword1',
      }).success
    ).toBe(true);
  });

  it('restricts parent invitations and teacher classes strictly to grades 5-11', () => {
    expect(createParentInvitationSchema.safeParse({ intendedGrade: 6 }).success).toBe(true);
    expect(createParentInvitationSchema.safeParse({ intendedGrade: 3 }).success).toBe(false);
    expect(createClassSchema.safeParse({ name: '6A Riyaziyyat', gradeLevel: 6 }).success).toBe(
      true
    );
    expect(createClassSchema.safeParse({ name: '12A', gradeLevel: 12 }).success).toBe(false);
  });
});

describe('@eduquest/shared Phase 3 Teacher, Classroom & Room Schemas', () => {
  it('validates class updates within grades 5-11', () => {
    expect(updateClassSchema.safeParse({ name: '6B Riyaziyyat', gradeLevel: 6 }).success).toBe(
      true
    );
    expect(updateClassSchema.safeParse({ isJoinLocked: true }).success).toBe(true);
    expect(updateClassSchema.safeParse({ gradeLevel: 4 }).success).toBe(false);
    expect(updateClassSchema.safeParse({ name: 'A' }).success).toBe(false);
  });

  it('validates room creation config bounds', () => {
    const validUuid = '00000000-0000-4000-8000-000000000001';
    expect(
      createRoomSchema.safeParse({
        title: 'Kəsrlər üzrə yarış',
        classId: validUuid,
        gameMode: 'speed_race',
        gradeLevel: 6,
        topicIds: [validUuid],
        questionCount: 10,
        durationSec: 600,
      }).success
    ).toBe(true);

    // Too few questions / empty topics / too short duration rejected
    expect(
      createRoomSchema.safeParse({
        title: 'Kəsrlər',
        classId: validUuid,
        gameMode: 'tower_defense',
        gradeLevel: 6,
        topicIds: [],
        questionCount: 10,
        durationSec: 600,
      }).success
    ).toBe(false);
    expect(
      createRoomSchema.safeParse({
        title: 'Kəsrlər',
        classId: validUuid,
        gameMode: 'tower_defense',
        gradeLevel: 6,
        topicIds: [validUuid],
        questionCount: 2,
        durationSec: 30,
      }).success
    ).toBe(false);
  });

  it('validates room status transitions and lifecycle state machine map', () => {
    expect(transitionRoomStatusSchema.safeParse({ nextStatus: 'STARTING' }).success).toBe(true);
    expect(transitionRoomStatusSchema.safeParse({ nextStatus: 'INVALID' }).success).toBe(false);

    expect(VALID_ROOM_TRANSITIONS.WAITING).toEqual(['STARTING', 'FINISHED']);
    expect(VALID_ROOM_TRANSITIONS.STARTING).toEqual(['ACTIVE', 'PAUSED', 'FINISHED']);
    expect(VALID_ROOM_TRANSITIONS.ACTIVE).toEqual(['PAUSED', 'FINISHED']);
    expect(VALID_ROOM_TRANSITIONS.PAUSED).toEqual(['ACTIVE', 'FINISHED']);
    expect(VALID_ROOM_TRANSITIONS.FINISHED).toEqual([]);
  });
});
