import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { AuthenticatedSession, UserRole } from '@eduquest/shared';
import { eduquestApi } from '../services/api-client';

export interface AuthContextValue {
  session: AuthenticatedSession | null;
  isHydrating: boolean;
  signInAsRole: (role: UserRole, customDisplayName?: string) => Promise<AuthenticatedSession>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export interface AuthProviderProps {
  children: ReactNode;
  initialSessionForTests?: AuthenticatedSession | null;
}

export function AuthProvider({ children, initialSessionForTests }: AuthProviderProps) {
  // Access token lives strictly in React memory (never persisted to localStorage or sessionStorage)
  const [session, setSession] = useState<AuthenticatedSession | null>(
    initialSessionForTests ?? null
  );
  const [isHydrating, setIsHydrating] = useState(initialSessionForTests === undefined);

  useEffect(() => {
    if (initialSessionForTests !== undefined) {
      return;
    }

    const controller = new AbortController();
    eduquestApi
      .refreshCookieSession(controller.signal)
      .then((restored) => {
        setSession(restored);
      })
      .catch(() => {
        setSession(null);
      })
      .finally(() => {
        setIsHydrating(false);
      });

    return () => controller.abort();
  }, [initialSessionForTests]);

  const signInAsRole = useCallback(
    async (role: UserRole, customDisplayName?: string): Promise<AuthenticatedSession> => {
      // No silent offline auth fallback: server verification + HttpOnly cookie issuance is mandatory
      const resolved = await eduquestApi.requestDemoSession(role);
      const finalSession: AuthenticatedSession = customDisplayName
        ? { ...resolved, displayName: customDisplayName }
        : resolved;

      setSession(finalSession);
      return finalSession;
    },
    []
  );

  const signOut = useCallback(async () => {
    try {
      await eduquestApi.logoutSession();
    } catch {
      // Clear in-memory client session even if network is unreachable during logout
    } finally {
      setSession(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ session, isHydrating, signInAsRole, signOut }),
    [session, isHydrating, signInAsRole, signOut]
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
