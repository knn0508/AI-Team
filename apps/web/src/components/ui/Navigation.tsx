import { Link } from 'react-router-dom';
import { LogOut, Menu, ShieldCheck } from 'lucide-react';
import { ROLE_LABELS_AZ, type AuthenticatedSession } from '@eduquest/shared';
import { Avatar } from './Avatar';
import { Badge } from './Badge';
import { Button } from './Button';

export interface NavigationProps {
  session: AuthenticatedSession | null;
  onOpenMobileMenu?: () => void;
  onSignOut?: () => void;
  apiHealthy?: boolean | null;
}

export function Navigation({ session, onOpenMobileMenu, onSignOut, apiHealthy }: NavigationProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#23356E] bg-[#14204A] text-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          {session && onOpenMobileMenu && (
            <button
              type="button"
              onClick={onOpenMobileMenu}
              aria-label="Naviqasiya menyusunu aç"
              className="eq-pressable inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#2B4082] bg-[#1B2B5C] text-white lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}

          <Link
            to="/"
            className="inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE15A]"
          >
            <span className="font-mono-tabular inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFE15A] text-sm font-bold text-[#14204A]">
              EQ
            </span>
            <div className="flex flex-col">
              <span className="text-base font-bold tracking-tight text-white">EduQuest</span>
              <span className="text-[11px] font-medium text-[#C5D0EE]">
                Azərbaycan Məktəb Platforması
              </span>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          {apiHealthy !== undefined && apiHealthy !== null && (
            <span className="hidden sm:inline-flex">
              <Badge variant={apiHealthy ? 'emerald' : 'amber'}>
                <ShieldCheck className="h-3.5 w-3.5" />
                {apiHealthy ? 'API Aktivdir' : 'Yerli Önizləmə'}
              </Badge>
            </span>
          )}

          {session ? (
            <div className="flex items-center gap-2.5">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold text-white">{session.displayName}</p>
                <p className="text-xs text-[#FFE15A]">
                  {ROLE_LABELS_AZ[session.role]}
                  {session.studentTag ? ` · ${session.studentTag}` : ''}
                </p>
              </div>
              <Avatar
                name={session.displayName}
                preset={session.role === 'student' ? 'qartal_gold' : undefined}
                size="sm"
                levelBadge={session.role === 'student' ? 4 : undefined}
              />
              {onSignOut && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onSignOut}
                  aria-label="Hesabdan çıx"
                  className="text-white hover:bg-[#1F3168]"
                  leftIcon={<LogOut className="h-4 w-4" />}
                >
                  <span className="hidden sm:inline">Çıxış</span>
                </Button>
              )}
            </div>
          ) : (
            <Link to="/login">
              <Button variant="gold" size="sm">
                Daxil ol
              </Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
