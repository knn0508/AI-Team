import { useState, type ReactNode } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import type { UserRole } from '@eduquest/shared';
import { Navigation, Sidebar, type SidebarNavItem } from '../ui';
import { useApiHealth } from '../../hooks/useApiHealth';
import { ProtectedRoute } from '../../routes/ProtectedRoute';
import { useAuth } from '../../state/auth-context';

export interface WorkspaceShellProps {
  sectionTitleAz: string;
  allowedRoles: readonly UserRole[];
  navItems: SidebarNavItem[];
  sidebarFooter?: ReactNode;
}

export function WorkspaceShell({
  sectionTitleAz,
  allowedRoles,
  navItems,
  sidebarFooter,
}: WorkspaceShellProps) {
  const { session, signOut } = useAuth();
  const apiHealthy = useApiHealth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSignOut = () => {
    signOut();
    navigate('/login');
  };

  return (
    <ProtectedRoute allowedRoles={allowedRoles}>
      <div className="flex min-h-screen flex-col bg-[#F5F7FC]">
        <Navigation
          session={session}
          apiHealthy={apiHealthy}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onSignOut={handleSignOut}
        />

        <div className="mx-auto flex w-full max-w-7xl flex-1">
          <Sidebar
            sectionTitleAz={sectionTitleAz}
            items={navItems}
            isMobileOpen={mobileOpen}
            onCloseMobile={() => setMobileOpen(false)}
            footerSlot={sidebarFooter}
          />
          <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
            <Outlet />
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
