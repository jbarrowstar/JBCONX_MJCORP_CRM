import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { MoreHorizontal } from 'lucide-react';
import { isFieldAgentRole } from '@shared/auth/roles';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import { setMobileNavOpen } from '../../redux/slices/uiSlice';
import { navItemsFor } from './navigation';

/**
 * Thumb-friendly bottom navigation for phones (< md), for every role.
 * - Pilots: their five destinations (Home, Leads, Attendance, Visits, Profile) — the whole Pilot workspace.
 * - Management: the four daily destinations plus "More", which opens the full navigation drawer.
 * It is part of the shell's flex column (not overlaid on the page), so it never hides content.
 */
export const BottomNav: React.FC = () => {
  const dispatch = useAppDispatch();
  const { pathname } = useLocation();
  const { user } = useAppSelector((s) => s.auth);
  const pilot = isFieldAgentRole(user?.role);
  const items = navItemsFor(user?.role).filter((i) => i.bottomNav);
  const onMoreScreen = !pilot && !items.some((i) => pathname === i.path || pathname.startsWith(i.path + '/'));

  const cell = (active: boolean) =>
    `flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 py-1 rounded-lg text-[10px] font-semibold transition-colors ${
      active ? 'text-brand-700' : 'text-slate-500 hover:text-slate-700'
    }`;
  const pill = (active: boolean) => `flex items-center justify-center w-12 h-7 rounded-full transition-colors ${active ? 'bg-brand-50' : ''}`;

  return (
    <nav
      className="md:hidden flex-shrink-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] flex items-stretch justify-around"
      aria-label="Quick navigation"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink key={item.path} to={item.path} className={({ isActive }) => cell(isActive)}>
            {({ isActive }) => (
              <>
                <span className={pill(isActive)}>
                  <Icon className="w-5 h-5" />
                </span>
                <span className="truncate max-w-full">{item.shortName ?? item.name}</span>
              </>
            )}
          </NavLink>
        );
      })}
      {!pilot && (
        <button type="button" onClick={() => dispatch(setMobileNavOpen(true))} className={cell(onMoreScreen)} aria-label="More navigation">
          <span className={pill(onMoreScreen)}>
            <MoreHorizontal className="w-5 h-5" />
          </span>
          <span>More</span>
        </button>
      )}
    </nav>
  );
};
