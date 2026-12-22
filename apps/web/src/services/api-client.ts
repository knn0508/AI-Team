import {
  ERROR_MESSAGES_AZ,
  type ApiErrorDetail,
  type ApiResponse,
  type AppErrorCode,
  type AuthUser,
  type CreatedParentInvitation,
  type CreateClassInput,
  type CreateParentInvitationInput,
  type CreateRoomInput,
  type CurriculumTopicDto,
  type EnrolledStudentProfileDto,
  type GameAnswerFeedbackDto,
  type GameCatalogItemDto,
  type GameResultDto,
  type GameSessionDto,
  type GenerateQuestionsInput,
  type HealthStatusDto,
  type InvitationValidationResult,
  type LoginInput,
  type MistakeBankOverviewDto,
  type ParentChildSummary,
  type ParentInvitationSummary,
  type QuestionBankStatsDto,
  type QuestionDraftDto,
  type QuestionFilterMetadataDto,
  type RegisterParentInput,
  type RegisterStudentInput,
  type RegisterTeacherInput,
  type RoomStatus,
  type SinglePlayerGameType,
  type StartGameSessionInput,
  type StudentDashboardSummaryDto,
  type StudentPublicQuestionDto,
  type StudentSelfProfile,
  type SubmitGameAnswerInput,
  type TeacherClassDetailDto,
  type TeacherClassSummary,
  type TeacherDashboardOverviewDto,
  type TeacherQuestionDto,
  type TeacherRoomDetailDto,
  type TeacherRoomSummaryDto,
  type UpdateClassInput,
  type UpdateDraftInput,
  type UpdateQuestionInput,
} from '@eduquest/shared';

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ??
  (import.meta.env.DEV ? 'http://localhost:4000/api/v1' : '/api/v1');

export class ApiClientError extends Error {
  public readonly code: AppErrorCode;
  public readonly details?: ApiErrorDetail[];
  public readonly statusCode: number;

  constructor(
    code: AppErrorCode,
    messageAz: string,
    statusCode: number,
    details?: ApiErrorDetail[]
  ) {
    super(messageAz);
    this.name = 'ApiClientError';
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Client-Type': 'web',
  };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      credentials: 'include',
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });
  } catch {
    throw new ApiClientError(
      'ERR_INTERNAL',
      'Serverlə əlaqə qurulmadı. İnternet bağlantısını və ya API xidmətini yoxlayın.',
      0
    );
  }

  const payload = (await response.json()) as ApiResponse<T>;
  if (!response.ok || !payload.ok) {
    if (!payload.ok) {
      throw new ApiClientError(
        payload.error.code,
        payload.error.messageAz,
        response.status,
        payload.error.details
      );
    }
    throw new ApiClientError('ERR_INTERNAL', ERROR_MESSAGES_AZ.ERR_INTERNAL, response.status);
  }

  return payload.data;
}

export const eduquestApi = {
  getHealth(signal?: AbortSignal): Promise<HealthStatusDto> {
    return apiRequest<HealthStatusDto>('/health', { signal });
  },

  // Email + Password Auth (HttpOnly cookie session, zero tokens in JS responses)
  login(input: LoginInput): Promise<{ user: AuthUser }> {
    return apiRequest<{ user: AuthUser }>('/auth/login', {
      method: 'POST',
      body: input,
    });
  },
  registerParent(input: RegisterParentInput): Promise<{ user: AuthUser }> {
    return apiRequest<{ user: AuthUser }>('/auth/register/parent', {
      method: 'POST',
      body: input,
    });
  },
  registerTeacher(input: RegisterTeacherInput): Promise<{ user: AuthUser }> {
    return apiRequest<{ user: AuthUser }>('/auth/register/teacher', {
      method: 'POST',
      body: input,
    });
  },
  registerStudent(input: RegisterStudentInput): Promise<{ user: AuthUser }> {
    return apiRequest<{ user: AuthUser }>('/auth/register/student', {
      method: 'POST',
      body: input,
    });
  },
  validateInvitationCode(invitationCode: string): Promise<InvitationValidationResult> {
    return apiRequest<InvitationValidationResult>('/auth/invitations/validate', {
      method: 'POST',
      body: { invitationCode },
    });
  },
  getMe(signal?: AbortSignal): Promise<{ user: AuthUser }> {
    return apiRequest<{ user: AuthUser }>('/auth/me', { signal });
  },
  refreshCookieSession(signal?: AbortSignal): Promise<{ user: AuthUser }> {
    return apiRequest<{ user: AuthUser }>('/auth/token/refresh', {
      method: 'POST',
      signal,
    });
  },
  logoutSession(): Promise<{ loggedOut: boolean }> {
    return apiRequest<{ loggedOut: boolean }>('/auth/logout', {
      method: 'POST',
    });
  },

  // Parent Invitation Management
  createParentInvitation(input: CreateParentInvitationInput): Promise<CreatedParentInvitation> {
    return apiRequest<CreatedParentInvitation>('/parent/invitations', {
      method: 'POST',
      body: input,
    });
  },
  listParentInvitations(signal?: AbortSignal): Promise<ParentInvitationSummary[]> {
    return apiRequest<ParentInvitationSummary[]>('/parent/invitations', { signal });
  },
  revokeParentInvitation(inviteId: string): Promise<{ revoked: boolean }> {
    return apiRequest<{ revoked: boolean }>(`/parent/invitations/${inviteId}/revoke`, {
      method: 'POST',
    });
  },
  listParentChildren(signal?: AbortSignal): Promise<ParentChildSummary[]> {
    return apiRequest<ParentChildSummary[]>('/parent/children', { signal });
  },

  // Curriculum & Teacher Classroom / Room Management (Phase 3)
  listCurriculumTopics(grade?: number, signal?: AbortSignal): Promise<CurriculumTopicDto[]> {
    const query = grade !== undefined ? `?grade=${grade}` : '';
    return apiRequest<CurriculumTopicDto[]>(`/curriculum/topics${query}`, { signal });
  },
  getTeacherDashboard(signal?: AbortSignal): Promise<TeacherDashboardOverviewDto> {
    return apiRequest<TeacherDashboardOverviewDto>('/teacher/dashboard', { signal });
  },
  listTeacherClasses(signal?: AbortSignal): Promise<TeacherClassSummary[]> {
    return apiRequest<TeacherClassSummary[]>('/teacher/classes', { signal });
  },
  createTeacherClass(input: CreateClassInput): Promise<TeacherClassSummary> {
    return apiRequest<TeacherClassSummary>('/teacher/classes', {
      method: 'POST',
      body: input,
    });
  },
  getTeacherClassDetail(classId: string, signal?: AbortSignal): Promise<TeacherClassDetailDto> {
    return apiRequest<TeacherClassDetailDto>(`/teacher/classes/${classId}`, { signal });
  },
  updateTeacherClass(classId: string, input: UpdateClassInput): Promise<TeacherClassSummary> {
    return apiRequest<TeacherClassSummary>(`/teacher/classes/${classId}`, {
      method: 'PATCH',
      body: input,
    });
  },
  regenerateTeacherClassCode(classId: string): Promise<TeacherClassSummary> {
    return apiRequest<TeacherClassSummary>(`/teacher/classes/${classId}/code/regenerate`, {
      method: 'POST',
    });
  },
  revokeTeacherClassCode(classId: string): Promise<TeacherClassSummary> {
    return apiRequest<TeacherClassSummary>(`/teacher/classes/${classId}/code/revoke`, {
      method: 'POST',
    });
  },
  removeStudentFromClass(classId: string, studentId: string): Promise<{ removed: boolean }> {
    return apiRequest<{ removed: boolean }>(`/teacher/classes/${classId}/students/${studentId}`, {
      method: 'DELETE',
    });
  },
  getTeacherStudentProfile(
    studentId: string,
    signal?: AbortSignal
  ): Promise<EnrolledStudentProfileDto> {
    return apiRequest<EnrolledStudentProfileDto>(`/teacher/students/${studentId}`, { signal });
  },
  listTeacherRooms(signal?: AbortSignal): Promise<TeacherRoomSummaryDto[]> {
    return apiRequest<TeacherRoomSummaryDto[]>('/teacher/rooms', { signal });
  },
  createTeacherRoom(input: CreateRoomInput): Promise<TeacherRoomDetailDto> {
    return apiRequest<TeacherRoomDetailDto>('/teacher/rooms', {
      method: 'POST',
      body: input,
    });
  },
  getTeacherRoomDetail(roomId: string, signal?: AbortSignal): Promise<TeacherRoomDetailDto> {
    return apiRequest<TeacherRoomDetailDto>(`/teacher/rooms/${roomId}`, { signal });
  },
  transitionTeacherRoomStatus(
    roomId: string,
    nextStatus: RoomStatus
  ): Promise<TeacherRoomDetailDto> {
    return apiRequest<TeacherRoomDetailDto>(`/teacher/rooms/${roomId}/transition`, {
      method: 'POST',
      body: { nextStatus },
    });
  },

  // Student Self-Only Profile & Class Enrollment
  getStudentProfile(signal?: AbortSignal): Promise<StudentSelfProfile> {
    return apiRequest<StudentSelfProfile>('/student/profile', { signal });
  },
  enrollStudentClass(classCode: string): Promise<StudentSelfProfile> {
    return apiRequest<StudentSelfProfile>('/student/enroll', {
      method: 'POST',
      body: { classCode },
    });
  },

  // Phase 4: Question Engine, Curriculum Bank & AI Question Generation
  getQuestionFilters(signal?: AbortSignal): Promise<QuestionFilterMetadataDto> {
    return apiRequest<QuestionFilterMetadataDto>('/questions/filters', { signal });
  },
  getQuestionBankStats(signal?: AbortSignal): Promise<QuestionBankStatsDto> {
    return apiRequest<QuestionBankStatsDto>('/teacher/questions/stats', { signal });
  },
  listTeacherQuestions(
    params: Record<string, string | number | undefined> = {},
    signal?: AbortSignal
  ): Promise<{ items: TeacherQuestionDto[]; total: number; page: number; limit: number }> {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') sp.set(k, String(v));
    }
    const qs = sp.toString();
    return apiRequest(`/teacher/questions${qs ? `?${qs}` : ''}`, { signal });
  },
  generateQuestionDrafts(input: GenerateQuestionsInput): Promise<QuestionDraftDto[]> {
    return apiRequest<QuestionDraftDto[]>('/teacher/questions/generate', {
      method: 'POST',
      body: input,
    });
  },
  listTeacherDrafts(status?: string, signal?: AbortSignal): Promise<QuestionDraftDto[]> {
    const qs = status ? `?status=${encodeURIComponent(status)}` : '';
    return apiRequest<QuestionDraftDto[]>(`/teacher/questions/drafts${qs}`, { signal });
  },
  updateTeacherDraft(draftId: string, input: UpdateDraftInput): Promise<QuestionDraftDto> {
    return apiRequest<QuestionDraftDto>(`/teacher/questions/drafts/${draftId}`, {
      method: 'PATCH',
      body: input,
    });
  },
  approveTeacherDraft(
    draftId: string,
    visibilityScope: 'teacher_private' | 'school_shared' | 'global_verified' = 'teacher_private'
  ): Promise<TeacherQuestionDto> {
    return apiRequest<TeacherQuestionDto>(`/teacher/questions/drafts/${draftId}/approve`, {
      method: 'POST',
      body: { visibilityScope },
    });
  },
  rejectTeacherDraft(draftId: string, reason: string): Promise<QuestionDraftDto> {
    return apiRequest<QuestionDraftDto>(`/teacher/questions/drafts/${draftId}/reject`, {
      method: 'POST',
      body: { reason },
    });
  },
  updateApprovedQuestion(
    questionId: string,
    input: UpdateQuestionInput
  ): Promise<TeacherQuestionDto> {
    return apiRequest<TeacherQuestionDto>(`/teacher/questions/${questionId}`, {
      method: 'PATCH',
      body: input,
    });
  },
  archiveQuestion(questionId: string): Promise<{ archived: boolean }> {
    return apiRequest<{ archived: boolean }>(`/teacher/questions/${questionId}/archive`, {
      method: 'POST',
    });
  },
  listStudentQuestions(
    params: Record<string, string | number | undefined> = {},
    signal?: AbortSignal
  ): Promise<{ items: StudentPublicQuestionDto[]; total: number; page: number; limit: number }> {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') sp.set(k, String(v));
    }
    const qs = sp.toString();
    return apiRequest(`/student/questions${qs ? `?${qs}` : ''}`, { signal });
  },

  // Phase 5: Single-Player Game Engine & Mistake Bank
  getStudentDashboard(signal?: AbortSignal): Promise<StudentDashboardSummaryDto> {
    return apiRequest<StudentDashboardSummaryDto>('/student/dashboard', { signal });
  },
  listStudentGames(signal?: AbortSignal): Promise<GameCatalogItemDto[]> {
    return apiRequest<GameCatalogItemDto[]>('/student/games', { signal });
  },
  startGameSession(
    gameType: SinglePlayerGameType,
    input: StartGameSessionInput = {}
  ): Promise<GameSessionDto> {
    return apiRequest<GameSessionDto>(`/student/games/${gameType}/sessions`, {
      method: 'POST',
      body: input,
    });
  },
  getGameSession(sessionId: string, signal?: AbortSignal): Promise<GameSessionDto> {
    return apiRequest<GameSessionDto>(`/student/games/sessions/${sessionId}`, { signal });
  },
  submitGameAnswer(
    sessionId: string,
    input: SubmitGameAnswerInput
  ): Promise<GameAnswerFeedbackDto> {
    return apiRequest<GameAnswerFeedbackDto>(`/student/games/sessions/${sessionId}/answers`, {
      method: 'POST',
      body: input,
    });
  },
  abandonGameSession(sessionId: string): Promise<{ abandoned: boolean }> {
    return apiRequest<{ abandoned: boolean }>(`/student/games/sessions/${sessionId}/abandon`, {
      method: 'POST',
    });
  },
  listStudentGameResults(signal?: AbortSignal): Promise<GameResultDto[]> {
    return apiRequest<GameResultDto[]>('/student/games/results', { signal });
  },
  getStudentMistakes(signal?: AbortSignal): Promise<MistakeBankOverviewDto> {
    return apiRequest<MistakeBankOverviewDto>('/student/mistakes', { signal });
  },
};
