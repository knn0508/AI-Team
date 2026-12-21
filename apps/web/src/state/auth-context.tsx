import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type {
  AuthUser,
  LoginInput,
  RegisterParentInput,
  RegisterStudentInput,
  RegisterTeacherInput,
} from '@eduquest/shared';
import { eduquestApi } from '../services/api-client';

export interface AuthContextValue {
  session: AuthUser | null;
  isHydrating: boolean;
  login: (input: LoginInput) => Promise<AuthUser>;
  registerParent: (input: RegisterParentInput) => Promise<AuthUser>;
  registerTeacher: (input: RegisterTeacherInput) => Promise<AuthUser>;
  registerStudent: (input: RegisterStudentInput) => Promise<AuthUser>;
  refreshUser: () => Promise<AuthUser | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export interface AuthProviderProps {
  children: ReactNode;
  initialSessionForTests?: AuthUser | null;
}

export function AuthProvider({ children, initialSessionForTests }: AuthProviderProps) {
  // Zero tokens stored in React state, localStorage, or sessionStorage.
  // Authentication is maintained strictly via HttpOnly cookies verified on the backend.
  const [session, setSession] = useState<AuthUser | null>(initialSessionForTests ?? null);
  const [isHydrating, setIsHydrating] = useState(initialSessionForTests === undefined);

  useEffect(() => {
    if (initialSessionForTests !== undefined) {
      return;
    }

    const controller = new AbortController();

    async function hydrate() {
      try {
        const res = await eduquestApi.getMe(controller.signal);
        setSession(res.user);
      } catch {
        // Access cookie may be expired; attempt silent HttpOnly refresh rotation once.
        try {
          const refreshed = await eduquestApi.refreshCookieSession(controller.signal);
          setSession(refreshed.user);
        } catch {
          setSession(null);
        }
      } finally {
        setIsHydrating(false);
      }
    }

    void hydrate();
    return () => controller.abort();
  }, [initialSessionForTests]);

  const login = useCallback(async (input: LoginInput): Promise<AuthUser> => {
    const res = await eduquestApi.login(input);
    setSession(res.user);
    return res.user;
  }, []);

  const registerParent = useCallback(async (input: RegisterParentInput): Promise<AuthUser> => {
    const res = await eduquestApi.registerParent(input);
    setSession(res.user);
    return res.user;
  }, []);

  const registerTeacher = useCallback(async (input: RegisterTeacherInput): Promise<AuthUser> => {
    const res = await eduquestApi.registerTeacher(input);
    setSession(res.user);
    return res.user;
  }, []);

  const registerStudent = useCallback(async (input: RegisterStudentInput): Promise<AuthUser> => {
    const res = await eduquestApi.registerStudent(input);
    setSession(res.user);
    return res.user;
  }, []);

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const res = await eduquestApi.getMe();
      setSession(res.user);
      return res.user;
    } catch {
      setSession(null);
      return null;
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await eduquestApi.logoutSession();
    } catch {
      // Always clear in-memory user profile on logout even if network drops
    } finally {
      setSession(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      isHydrating,
      login,
      registerParent,
      registerTeacher,
      registerStudent,
      refreshUser,
      signOut,
    }),
    [
      session,
      isHydrating,
      login,
      registerParent,
      registerTeacher,
      registerStudent,
      refreshUser,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth yalnız AuthProvider daxilində istifadə edilə bilər.');
  }
  return ctx;
}
