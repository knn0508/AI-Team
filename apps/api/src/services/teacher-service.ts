import {
  VALID_ROOM_TRANSITIONS,
  type CreateRoomInput,
  type CurriculumTopicDto,
  type EnrolledStudentProfileDto,
  type MasteryBand,
  type RoomConfigDto,
  type RoomGameMode,
  type RoomParticipantResultDto,
  type RoomStatus,
  type TeacherClassDetailDto,
  type TeacherClassSummary,
  type TeacherDashboardOverviewDto,
  type TeacherRoomDetailDto,
  type TeacherRoomSummaryDto,
  type UpdateClassInput,
} from '@eduquest/shared';
import type { LoadedAppEnv } from '../config/env.js';
import type { DbAdapter } from '../db/client.js';
import { AppError } from '../errors/app-error.js';
import { generateClassCode, generateRoomPin, hashInvitationCode } from '../security/crypto.js';

function isPgUniqueViolation(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: string }).code === '23505'
  );
}

function parseRoomConfig(raw: unknown): RoomConfigDto {
  const obj = (raw ?? {}) as Partial<RoomConfigDto>;
  return {
    gradeLevel: Number(obj.gradeLevel ?? 6),
    topicIds: Array.isArray(obj.topicIds) ? obj.topicIds : [],
    topicTitlesAz: Array.isArray(obj.topicTitlesAz) ? obj.topicTitlesAz : [],
    questionCount: Number(obj.questionCount ?? 10),
    durationSec: Number(obj.durationSec ?? 600),
  };
}

function deriveMasteryBand(avgScore: number, attemptsCount: number): MasteryBand {
  if (attemptsCount < 5) return 'insufficient_data';
  if (avgScore < 0.5) return 'needs_support';
  if (avgScore < 0.7) return 'developing';
  if (avgScore < 0.88) return 'proficient';
  return 'mastered';
}

export async function listCurriculumTopics(
  db: DbAdapter,
  gradeLevel?: number
): Promise<CurriculumTopicDto[]> {
  const res =
    gradeLevel !== undefined
      ? await db.query<{
          topic_id: string;
          grade_level: number;
          standard_code: string;
          title_az: string;
          sort_order: number;
        }>(
          `SELECT topic_id, grade_level, standard_code, title_az, sort_order
           FROM curriculum_topics
           WHERE subject_slug = 'mathematics' AND grade_level = $1
           ORDER BY grade_level ASC, sort_order ASC`,
          [gradeLevel]
        )
      : await db.query<{
          topic_id: string;
          grade_level: number;
          standard_code: string;
          title_az: string;
          sort_order: number;
        }>(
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
    sortOrder: r.sort_order,
  }));
}

async function assertClassOwnership(
  db: DbAdapter,
  teacherUserId: string,
  classId: string
): Promise<{
  class_id: string;
  name: string;
  grade_level: number;
  subject_slug: string;
  permanent_class_code: string;
  is_join_locked: boolean;
  created_at: string;
}> {
  const res = await db.query<{
    class_id: string;
    teacher_user_id: string;
    name: string;
    grade_level: number;
    subject_slug: string;
    permanent_class_code: string;
    is_join_locked: boolean;
    created_at: string;
  }>(
    `SELECT class_id, teacher_user_id, name, grade_level, subject_slug,
            permanent_class_code, is_join_locked, created_at
     FROM classes
     WHERE class_id = $1 AND archived_at IS NULL`,
    [classId]
  );

  const row = res.rows[0];
  if (!row) {
    throw new AppError('ERR_NOT_FOUND', 404, 'Sinif tapılmadı.');
  }
  if (row.teacher_user_id !== teacherUserId) {
    throw new AppError('ERR_FORBIDDEN', 403, 'Bu sinfə giriş icazəniz yoxdur.');
  }
  return row;
}

/**
 * Privacy-safe enrolled student builder: NEVER selects email, phone, password_hash, or user_id.
 */
async function loadEnrolledStudents(
  db: DbAdapter,
  teacherUserId: string,
  classId: string
): Promise<EnrolledStudentProfileDto[]> {
  const studentsRes = await db.query<{
    student_id: string;
    display_name: string;
    avatar_key: string;
    grade_level: number;
    student_tag: string;
    joined_at: string;
    total_attempts: string;
    avg_mastery: string | null;
    last_active_at: string | null;
  }>(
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
  const membershipsMap = new Map<string, { classId: string; name: string; gradeLevel: number }[]>();

  if (studentIds.length > 0) {
    // Only return memberships inside classes owned by THIS teacher (strict cross-teacher privacy boundary)
    const memRes = await db.query<{
      student_id: string;
      class_id: string;
      name: string;
      grade_level: number;
    }>(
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
      classMemberships: membershipsMap.get(r.student_id) ?? [],
    };
  });
}

export async function getTeacherClassDetail(
  db: DbAdapter,
  teacherUserId: string,
  classId: string
): Promise<TeacherClassDetailDto> {
  const cls = await assertClassOwnership(db, teacherUserId, classId);
  const students = await loadEnrolledStudents(db, teacherUserId, classId);

  return {
    classId: cls.class_id,
    name: cls.name,
    gradeLevel: cls.grade_level,
    subjectSlug: cls.subject_slug,
    permanentClassCode: cls.permanent_class_code,
    isJoinLocked: cls.is_join_locked,
    studentCount: students.length,
    createdAt: cls.created_at,
    students,
  };
}

export async function updateTeacherClass(
  db: DbAdapter,
  teacherUserId: string,
  classId: string,
  input: UpdateClassInput
): Promise<TeacherClassSummary> {
  const existing = await assertClassOwnership(db, teacherUserId, classId);
  const nextName = input.name?.trim() ?? existing.name;
  const nextGrade = input.gradeLevel ?? existing.grade_level;
  const nextLocked = input.isJoinLocked ?? existing.is_join_locked;

  const res = await db.query<{
    class_id: string;
    name: string;
    grade_level: number;
    subject_slug: string;
    permanent_class_code: string;
    is_join_locked: boolean;
    created_at: string;
    student_count: string;
  }>(
    `UPDATE classes c
     SET name = $1, grade_level = $2, is_join_locked = $3
     WHERE c.class_id = $4 AND c.teacher_user_id = $5
     RETURNING c.class_id, c.name, c.grade_level, c.subject_slug,
               c.permanent_class_code, c.is_join_locked, c.created_at,
               (SELECT COUNT(*) FROM class_enrollments ce WHERE ce.class_id = c.class_id AND ce.status = 'active') AS student_count`,
    [nextName, nextGrade, nextLocked, classId, teacherUserId]
  );

  const row = res.rows[0];
  if (!row) throw new AppError('ERR_NOT_FOUND', 404, 'Sinif tapılmadı.');

  return {
    classId: row.class_id,
    name: row.name,
    gradeLevel: row.grade_level,
    subjectSlug: row.subject_slug,
    permanentClassCode: row.permanent_class_code,
    isJoinLocked: row.is_join_locked,
    studentCount: Number(row.student_count),
    createdAt: row.created_at,
  };
}

export async function regenerateTeacherClassCode(
  db: DbAdapter,
  env: LoadedAppEnv,
  teacherUserId: string,
  classId: string
): Promise<TeacherClassSummary> {
  const existing = await assertClassOwnership(db, teacherUserId, classId);

  let code = '';
  let codeHash = '';
  for (let attempt = 0; attempt < 8; attempt++) {
    code = generateClassCode(existing.grade_level);
    codeHash = hashInvitationCode(code, env.INVITE_CODE_PEPPER);
    const collision = await db.query<{ class_id: string }>(
      'SELECT class_id FROM classes WHERE permanent_class_code = $1 OR invite_code_hash = $2',
      [code, codeHash]
    );
    if (collision.rows.length === 0) break;
  }

  const res = await db.query<{
    class_id: string;
    name: string;
    grade_level: number;
    subject_slug: string;
    permanent_class_code: string;
    is_join_locked: boolean;
    created_at: string;
    student_count: string;
  }>(
    `UPDATE classes c
     SET permanent_class_code = $1, invite_code_hash = $2, is_join_locked = FALSE
     WHERE c.class_id = $3 AND c.teacher_user_id = $4
     RETURNING c.class_id, c.name, c.grade_level, c.subject_slug,
               c.permanent_class_code, c.is_join_locked, c.created_at,
               (SELECT COUNT(*) FROM class_enrollments ce WHERE ce.class_id = c.class_id AND ce.status = 'active') AS student_count`,
    [code, codeHash, classId, teacherUserId]
  );

  const row = res.rows[0];
  if (!row) throw new AppError('ERR_NOT_FOUND', 404, 'Sinif tapılmadı.');

  return {
    classId: row.class_id,
    name: row.name,
    gradeLevel: row.grade_level,
    subjectSlug: row.subject_slug,
    permanentClassCode: row.permanent_class_code,
    isJoinLocked: row.is_join_locked,
    studentCount: Number(row.student_count),
    createdAt: row.created_at,
  };
}

export async function revokeTeacherClassCode(
  db: DbAdapter,
  teacherUserId: string,
  classId: string
): Promise<TeacherClassSummary> {
  await assertClassOwnership(db, teacherUserId, classId);

  const res = await db.query<{
    class_id: string;
    name: string;
    grade_level: number;
    subject_slug: string;
    permanent_class_code: string;
    is_join_locked: boolean;
    created_at: string;
    student_count: string;
  }>(
    `UPDATE classes c
     SET invite_code_hash = NULL, is_join_locked = TRUE
     WHERE c.class_id = $1 AND c.teacher_user_id = $2
     RETURNING c.class_id, c.name, c.grade_level, c.subject_slug,
               c.permanent_class_code, c.is_join_locked, c.created_at,
               (SELECT COUNT(*) FROM class_enrollments ce WHERE ce.class_id = c.class_id AND ce.status = 'active') AS student_count`,
    [classId, teacherUserId]
  );

  const row = res.rows[0];
  if (!row) throw new AppError('ERR_NOT_FOUND', 404, 'Sinif tapılmadı.');

  return {
    classId: row.class_id,
    name: row.name,
    gradeLevel: row.grade_level,
    subjectSlug: row.subject_slug,
    permanentClassCode: row.permanent_class_code,
    isJoinLocked: row.is_join_locked,
    studentCount: Number(row.student_count),
    createdAt: row.created_at,
  };
}

export async function removeStudentFromTeacherClass(
  db: DbAdapter,
  teacherUserId: string,
  classId: string,
  studentId: string
): Promise<void> {
  await assertClassOwnership(db, teacherUserId, classId);

  const res = await db.query<{ student_id: string }>(
    `UPDATE class_enrollments
     SET status = 'removed'
     WHERE class_id = $1 AND student_id = $2 AND status = 'active'
     RETURNING student_id`,
    [classId, studentId]
  );

  if (res.rows.length === 0) {
    throw new AppError('ERR_NOT_FOUND', 404, 'Bu sinifdə belə aktiv şagird tapılmadı.');
  }
}

export async function getTeacherStudentProfile(
  db: DbAdapter,
  teacherUserId: string,
  studentId: string
): Promise<EnrolledStudentProfileDto> {
  // Teacher may ONLY inspect a student actively enrolled in at least one of THIS teacher's classes
  const accessCheck = await db.query<{
    student_id: string;
    display_name: string;
    avatar_key: string;
    grade_level: number;
    student_tag: string;
    first_joined: string;
    total_attempts: string;
    avg_mastery: string | null;
    last_active_at: string | null;
  }>(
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
    throw new AppError('ERR_FORBIDDEN', 403, 'Bu şagird profilinə baxmaq icazəniz yoxdur.');
  }

  const memRes = await db.query<{ class_id: string; name: string; grade_level: number }>(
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
      gradeLevel: m.grade_level,
    })),
  };
}

function mapRoomSummaryRow(r: {
  session_id: string;
  title: string;
  class_id: string | null;
  class_name: string | null;
  game_skin: string;
  status: string;
  room_pin: string | null;
  config: unknown;
  participants_count: string;
  started_at: string | null;
  paused_at: string | null;
  finished_at: string | null;
  created_at: string;
}): TeacherRoomSummaryDto {
  return {
    sessionId: r.session_id,
    title: r.title,
    classId: r.class_id,
    className: r.class_name,
    gameMode: r.game_skin as RoomGameMode,
    status: r.status as RoomStatus,
    roomPin: r.room_pin,
    config: parseRoomConfig(r.config),
    participantsCount: Number(r.participants_count),
    startedAt: r.started_at,
    pausedAt: r.paused_at,
    finishedAt: r.finished_at,
    createdAt: r.created_at,
  };
}

export async function listTeacherRooms(
  db: DbAdapter,
  teacherUserId: string
): Promise<TeacherRoomSummaryDto[]> {
  const res = await db.query<{
    session_id: string;
    title: string;
    class_id: string | null;
    class_name: string | null;
    game_skin: string;
    status: string;
    room_pin: string | null;
    config: unknown;
    participants_count: string;
    started_at: string | null;
    paused_at: string | null;
    finished_at: string | null;
    created_at: string;
  }>(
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

export async function createTeacherRoom(
  db: DbAdapter,
  teacherUserId: string,
  input: CreateRoomInput,
  pinGenerator: () => string = generateRoomPin
): Promise<TeacherRoomDetailDto> {
  const cls = await assertClassOwnership(db, teacherUserId, input.classId);

  const topicsRes = await db.query<{ topic_id: string; title_az: string }>(
    `SELECT topic_id, title_az
     FROM curriculum_topics
     WHERE topic_id = ANY($1::uuid[])`,
    [input.topicIds]
  );
  if (topicsRes.rows.length === 0) {
    throw new AppError('ERR_VALIDATION', 400, 'Seçilmiş mövzular tapılmadı.');
  }

  const config: RoomConfigDto = {
    gradeLevel: input.gradeLevel,
    topicIds: topicsRes.rows.map((t) => t.topic_id),
    topicTitlesAz: topicsRes.rows.map((t) => t.title_az),
    questionCount: input.questionCount,
    durationSec: input.durationSec,
  };

  // Retry loop safely handles rare 6-digit active PIN collisions enforced by idx_active_room_pin
  for (let attempt = 0; attempt < 12; attempt++) {
    const candidatePin = pinGenerator();
    try {
      const inserted = await db.query<{
        session_id: string;
        title: string;
        class_id: string | null;
        game_skin: string;
        status: string;
        room_pin: string | null;
        config: unknown;
        started_at: string | null;
        paused_at: string | null;
        finished_at: string | null;
        created_at: string;
      }>(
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
          JSON.stringify(config),
        ]
      );

      const row = inserted.rows[0];
      if (!row) throw new AppError('ERR_INTERNAL', 500);

      return {
        ...mapRoomSummaryRow({
          ...row,
          class_name: cls.name,
          participants_count: '0',
        }),
        participants: [],
      };
    } catch (err) {
      if (isPgUniqueViolation(err)) {
        continue;
      }
      throw err;
    }
  }

  throw new AppError(
    'ERR_CONFLICT',
    409,
    'Unikal 6 rəqəmli otaq PİN kodu yaradıla bilmədi. Yenidən cəhd edin.'
  );
}

export async function getTeacherRoomDetail(
  db: DbAdapter,
  teacherUserId: string,
  roomId: string
): Promise<TeacherRoomDetailDto> {
  const res = await db.query<{
    session_id: string;
    host_teacher_id: string | null;
    title: string;
    class_id: string | null;
    class_name: string | null;
    game_skin: string;
    status: string;
    room_pin: string | null;
    config: unknown;
    started_at: string | null;
    paused_at: string | null;
    finished_at: string | null;
    created_at: string;
  }>(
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
    throw new AppError('ERR_NOT_FOUND', 404, 'Oyun otağı tapılmadı.');
  }
  if (room.host_teacher_id !== teacherUserId) {
    throw new AppError('ERR_FORBIDDEN', 403, 'Bu oyun otağına giriş icazəniz yoxdur.');
  }

  // Privacy-safe participant results: nickname + avatar + game score ONLY (no real email/PII)
  const partsRes = await db.query<{
    student_id: string;
    display_name: string;
    avatar_key: string;
    game_score: number;
    xp_awarded: number;
    max_streak: number;
    boss_questions_cleared: number;
  }>(
    `SELECT sp.student_id, sp.display_name, sp.avatar_key,
            gp.game_score, gp.xp_awarded, gp.max_streak, gp.boss_questions_cleared
     FROM game_participants gp
     JOIN student_profiles sp ON sp.student_id = gp.student_id
     WHERE gp.session_id = $1
     ORDER BY gp.game_score DESC, sp.display_name ASC`,
    [roomId]
  );

  const participants: RoomParticipantResultDto[] = partsRes.rows.map((p) => ({
    studentId: p.student_id,
    nickname: p.display_name,
    avatarKey: p.avatar_key,
    gameScore: p.game_score,
    xpAwarded: p.xp_awarded,
    maxStreak: p.max_streak,
    bossQuestionsCleared: p.boss_questions_cleared,
  }));

  return {
    ...mapRoomSummaryRow({
      ...room,
      participants_count: String(participants.length),
    }),
    participants,
  };
}

export async function transitionTeacherRoomStatus(
  db: DbAdapter,
  teacherUserId: string,
  roomId: string,
  nextStatus: RoomStatus
): Promise<TeacherRoomDetailDto> {
  await db.withTransaction(async (tx) => {
    const res = await tx.query<{
      session_id: string;
      host_teacher_id: string | null;
      status: RoomStatus;
    }>(
      `SELECT session_id, host_teacher_id, status
       FROM game_sessions
       WHERE session_id = $1 AND mode = 'live_room'
       FOR UPDATE`,
      [roomId]
    );

    const row = res.rows[0];
    if (!row) {
      throw new AppError('ERR_NOT_FOUND', 404, 'Oyun otağı tapılmadı.');
    }
    if (row.host_teacher_id !== teacherUserId) {
      throw new AppError('ERR_FORBIDDEN', 403, 'Bu otağı idarə etmək icazəniz yoxdur.');
    }

    const allowedNext = VALID_ROOM_TRANSITIONS[row.status];
    if (!allowedNext.includes(nextStatus)) {
      throw new AppError(
        'ERR_CONFLICT',
        409,
        `Otaq vəziyyəti "${row.status}" halından "${nextStatus}" halına keçirilə bilməz.`
      );
    }

    if (nextStatus === 'STARTING') {
      await tx.query(`UPDATE game_sessions SET status = 'STARTING' WHERE session_id = $1`, [
        roomId,
      ]);
    } else if (nextStatus === 'ACTIVE') {
      await tx.query(
        `UPDATE game_sessions
         SET status = 'ACTIVE',
             started_at = COALESCE(started_at, NOW()),
             paused_at = NULL
         WHERE session_id = $1`,
        [roomId]
      );
    } else if (nextStatus === 'PAUSED') {
      await tx.query(
        `UPDATE game_sessions SET status = 'PAUSED', paused_at = NOW() WHERE session_id = $1`,
        [roomId]
      );
    } else if (nextStatus === 'FINISHED') {
      // Expire the 6-digit PIN immediately when the room ends so it can be safely reused later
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

  return getTeacherRoomDetail(db, teacherUserId, roomId);
}

export async function getTeacherDashboardOverview(
  db: DbAdapter,
  teacherUserId: string
): Promise<TeacherDashboardOverviewDto> {
  const classesRes = await db.query<{
    class_id: string;
    name: string;
    grade_level: number;
    student_count: string;
    avg_mastery: string | null;
    sufficient_count: string;
  }>(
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

  const distinctStudentsRes = await db.query<{ total: string }>(
    `SELECT COUNT(DISTINCT ce.student_id) AS total
     FROM class_enrollments ce
     JOIN classes c ON c.class_id = ce.class_id
     WHERE c.teacher_user_id = $1 AND ce.status = 'active' AND c.archived_at IS NULL`,
    [teacherUserId]
  );

  const allRooms = await listTeacherRooms(db, teacherUserId);
  const activeRoomsCount = allRooms.filter((r) => r.status !== 'FINISHED').length;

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
      isDemoPlaceholder: !hasReal,
    };
  });

  const attentionRes = await db.query<{
    standard_code: string;
    title_az: string;
    grade_level: number;
    avg_mastery: string;
    support_count: string;
  }>(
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

  const topicsRequiringAttention =
    attentionRes.rows.length > 0
      ? attentionRes.rows.map((t) => ({
          topicCode: t.standard_code,
          titleAz: t.title_az,
          gradeLevel: t.grade_level,
          averageMasteryPercent: Math.round(Number(t.avg_mastery) * 100),
          studentsNeedingSupport: Number(t.support_count),
          isDemoPlaceholder: false,
        }))
      : (() => {
          hasDemoIndicators = true;
          return [
            {
              topicCode: 'AZ-MATH-G6-U2-T3',
              titleAz: 'Müxtəlif məxrəcli kəsrlərin toplanması',
              gradeLevel: 6,
              averageMasteryPercent: 48,
              studentsNeedingSupport: 0,
              isDemoPlaceholder: true,
            },
            {
              topicCode: 'AZ-MATH-G7-U3-T1',
              titleAz: 'Bir dəyişənli xətti tənliklər',
              gradeLevel: 7,
              averageMasteryPercent: 56,
              studentsNeedingSupport: 0,
              isDemoPlaceholder: true,
            },
          ];
        })();

  return {
    totalClasses: classesRes.rows.length,
    totalStudents: Number(distinctStudentsRes.rows[0]?.total ?? 0),
    activeRoomsCount,
    recentSessions: allRooms.slice(0, 5),
    classPerformance,
    topicsRequiringAttention,
    hasDemoIndicators,
  };
}
