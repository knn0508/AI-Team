import {
  ERROR_MESSAGES_AZ,
  type ApiErrorDetail,
  type ApiResponse,
  type AppErrorCode,
  type AuthenticatedSession,
  type HealthStatusDto,
  type UserRole,
} from '@eduquest/shared';

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? (import.meta.env.DEV ? 'http://localhost:4000/api/v1' : '/api/v1');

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
  accessToken?: string;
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
  if (options.accessToken) {
    headers.Authorization = `Bearer ${options.accessToken}`;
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
  requestDemoSession(role: UserRole): Promise<AuthenticatedSession> {
    return apiRequest<AuthenticatedSession>('/auth/demo-session', {
      method: 'POST',
      body: { role },
    });
  },
  refreshCookieSession(signal?: AbortSignal): Promise<AuthenticatedSession> {
    return apiRequest<AuthenticatedSession>('/auth/token/refresh', {
      method: 'POST',
      signal,
    });
  },
  logoutSession(): Promise<{ loggedOut: boolean }> {
    return apiRequest<{ loggedOut: boolean }>('/auth/logout', {
      method: 'POST',
    });
  },
};
