import { Link, useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { ROLE_DEFAULT_ROUTES, ROLE_LABELS_AZ } from '@eduquest/shared';
import { Button, Card, Navigation } from '../components/ui';
import { useAuth } from '../state/auth-context';

export function UnauthorizedPage() {
  const { session, signOut } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#F5F7FC]">
      <Navigation session={session} onSignOut={session ? () => void signOut() : undefined} />
      <main className="mx-auto max-w-lg px-4 py-16">
        <Card className="text-center">
          <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFE4DE] text-[#D0381E]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold text-[#14204A]">Bu bölməyə giriş icazəniz yoxdur</h1>
          <p className="mt-2 text-sm text-[#526080]">
            {session ? (
              <>
                Hazırda sistemə <strong>{ROLE_LABELS_AZ[session.role]}</strong> kimi daxil
                olmusunuz. Bu səhifə yalnız uyğun rol sahibləri üçündür.
              </>
            ) : (
              'Bu bölməyə daxil olmaq üçün hesabınıza giriş etməlisiniz.'
            )}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            {session ? (
              <Button variant="primary" onClick={() => navigate(ROLE_DEFAULT_ROUTES[session.role])}>
                Öz panelimə qayıt
              </Button>
            ) : (
              <Link to="/login">
                <Button variant="primary">Daxil ol</Button>
              </Link>
            )}
          </div>
        </Card>
      </main>
    </div>
  );
}
