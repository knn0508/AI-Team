import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { X } from 'lucide-react';

export interface SidebarNavItem {
  to: string;
  labelAz: string;
  icon: ReactNode;
  badgeText?: string;
  end?: boolean;
}

export interface SidebarProps {
  sectionTitleAz: string;
  items: SidebarNavItem[];
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  footerSlot?: ReactNode;
}

function renderNavList(items: SidebarNavItem[], onNavigate?: () => void) {
  return (
    <nav aria-label="Bölmə menyusu" className="flex flex-col gap-1">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) =>
            [
              // High-frequency desktop route tabs switch instantly without sluggish animation
              'flex min-h-[44px] items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2845BA]',
              isActive
                ? 'bg-[#14204A] text-[#FFE15A]'
                : 'text-[#314168] hover:bg-[#E8EDF8] hover:text-[#14204A]',
            ].join(' ')
          }
        >
          <span className="flex items-center gap-2.5">
            {item.icon}
            <span>{item.labelAz}</span>
          </span>
          {item.badgeText && (
            <span className="font-mono-tabular rounded-full bg-[#FFE15A] px-2 py-0.5 text-[11px] font-bold text-[#14204A]">
              {item.badgeText}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

export function Sidebar({
  sectionTitleAz,
  items,
  isMobileOpen,
  onCloseMobile,
  footerSlot,
}: SidebarProps) {
  return (
    <>
      {/* Desktop Permanent Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#DCE2F2] bg-white p-4 lg:flex lg:flex-col lg:justify-between">
        <div>
          <p className="mb-3 px-3 text-xs font-bold tracking-wider text-[#6A7899] uppercase">
            {sectionTitleAz}
          </p>
          {renderNavList(items)}
        </div>
        {footerSlot && <div className="mt-6 border-t border-[#EAEEF8] pt-4">{footerSlot}</div>}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-40 bg-[#0E1738]/55 lg:hidden" onClick={onCloseMobile}>
          <aside
            aria-label={sectionTitleAz}
            onClick={(e) => e.stopPropagation()}
            className="eq-drawer-panel flex h-full w-72 flex-col justify-between bg-white p-4 shadow-2xl"
          >
            <div>
              <div className="mb-4 flex items-center justify-between px-2">
                <p className="text-xs font-bold tracking-wider text-[#6A7899] uppercase">
                  {sectionTitleAz}
                </p>
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label="Menyunu bağla"
                  className="eq-pressable inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#526080] hover:bg-[#EEF2FA]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {renderNavList(items, onCloseMobile)}
            </div>
            {footerSlot && <div className="mt-6 border-t border-[#EAEEF8] pt-4">{footerSlot}</div>}
          </aside>
        </div>
      )}
    </>
  );
}
