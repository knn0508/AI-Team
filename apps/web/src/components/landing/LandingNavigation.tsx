import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, LogOut, ShieldCheck } from 'lucide-react';
import { ROLE_DEFAULT_ROUTES, ROLE_LABELS_AZ, type AuthenticatedSession } from '@eduquest/shared';
import { Button } from '../ui';

export interface LandingNavigationProps {
  session: AuthenticatedSession | null;
  apiHealthy: boolean | null;
  onSignOut: () => void;
  onNavigateSection: (sectionId: string) => void;
}

export function LandingNavigation({
  session,
  apiHealthy,
  onSignOut,
  onNavigateSection,
}: LandingNavigationProps) {
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#060B1E]/75 backdrop-blur-md">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE15A]"
        >
          <span className="font-mono-tabular inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFE15A] text-sm font-bold text-[#0A122E] shadow-[0_0_24px_rgba(255,225,90,0.35)]">
            EQ
          </span>
          <div className="flex flex-col">
            <span className="text-base font-bold tracking-tight text-white">EduQuest</span>
            <span className="text-[11px] font-medium text-[#9FB0DA]">
              Azərbaycan Təhsil Kainatı
            </span>
          </div>
        </Link>

        <nav aria-label="Əsas bölmələr" className="hidden items-center gap-1 md:flex">
          {[
            { id: 'kesf-et', label: 'Necə işləyir?' },
            { id: 'oyun-kainati', label: 'Oyun rejimləri' },
            { id: 'inkisaf-yolu', label: 'İnkişaf yolu' },
            { id: 'muellim-valideyn', label: 'Müəllim və Valideyn' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigateSection(item.id)}
              className="eq-pressable cursor-pointer rounded-xl px-3.5 py-2 text-sm font-medium text-[#CED8F2] hover:bg-white/8 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE15A]"
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          {apiHealthy !== null && (
            <span
              className={[
                'hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold lg:inline-flex',
                apiHealthy
                  ? 'border-[#22C55E]/35 bg-[#0F2E22]/80 text-[#86EFAC]'
                  : 'border-white/15 bg-white/5 text-[#CBD5E1]',
              ].join(' ')}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {apiHealthy ? 'Sistem Aktivdir' : 'Önizləmə'}
            </span>
          )}

          {session ? (
            <div className="flex items-center gap-2">
              <Button
                variant="gold"
                size="sm"
                rightIcon={<ArrowRight className="h-4 w-4" />}
                onClick={() => navigate(ROLE_DEFAULT_ROUTES[session.role])}
              >
                {ROLE_LABELS_AZ[session.role]} paneli
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={onSignOut}
                aria-label="Hesabdan çıx"
                className="text-[#D5DBEE] hover:bg-white/10 hover:text-white"
                leftIcon={<LogOut className="h-4 w-4" />}
              >
                <span className="hidden sm:inline">Çıxış</span>
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-[#E2E8F8] hover:bg-white/10 hover:text-white"
                >
                  Daxil ol
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="gold" size="sm">
                  Öyrənməyə başla
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
