import type { ReactNode } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ROLE_DEFAULT_ROUTES, ROLE_LABELS_AZ, type UserRole } from '@eduquest/shared';
import { ShieldAlert } from 'lucide-react';
import { Button, Card, LoadingSkeleton } from '../components/ui';
import { useAuth } from '../state/auth-context';

export interface ProtectedRouteProps {
  allowedRoles: readonly UserRole[];
  children: ReactNode;
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { session, isHydrating } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (isHydrating) {
    return (
      <div className="mx-auto max-w-4xl p-6">
        <LoadingSkeleton lines={4} />
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (!allowedRoles.includes(session.role)) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <Card className="text-center">
          <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFE4DE] text-[#D0381E]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold text-[#14204A]">Bu bölməyə giriş icazəniz yoxdur</h1>
          <p className="mt-2 text-sm text-[#526080]">
            Hazırda sistemə <strong>{ROLE_LABELS_AZ[session.role]}</strong> kimi daxil olmusunuz. Bu
            səhifə yalnız uyğun rol sahibləri üçündür.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Button variant="primary" onClick={() => navigate(ROLE_DEFAULT_ROUTES[session.role])}>
              Öz panelimə qayıt
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
