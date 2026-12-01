import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Menu, Bell, LogOut, KeyRound, ChevronRight, CalendarDays } from 'lucide-react';
import { ROLE_LABELS, isFieldAgentRole } from '@shared/auth/roles';
import { JBConXLogo } from '@shared/components/JBConXLogo';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import { setMobileNavOpen } from '../../redux/slices/uiSlice';
import { signOut } from '../../redux/session';
import { ChangePasswordModal } from '../../features/auth/ChangePasswordModal';
import { navItemFor } from './navigation';

const initials = (name?: string) => (name ?? '?').split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase();

/**
 * Top bar of the application shell. Same component for every role; content adapts to role and screen size:
 * - Management: menu button below lg, breadcrumb, user + role, change password, sign out.
 * - Pilots: breadcrumb, today's date and employee code on larger screens; on phones a compact brand bar.
 */
export const Header: React.FC = () => {
  const dispatch = useAppDispatch();
  const { pathname } = useLocation();
  const current = navItemFor(pathname);
  const { user } = useAppSelector((state) => state.auth);
  const { items } = useAppSelector((state) => state.notification);
  const [showPassword, setShowPassword] = useState(false);
  const pilot = isFieldAgentRole(user?.role);
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <header className="flex-shrink-0 z-30 bg-white/95 md:bg-white/90 backdrop-blur border-b border-slate-200/80 pt-[env(safe-area-inset-top)]">
      <div className="h-14 md:h-16 flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {/* Management menu (phones & tablets). Pilots navigate with the bottom bar / sidebar. */}
          {!pilot && (
            <button
              type="button"
              onClick={() => dispatch(setMobileNavOpen(true))}
              className="icon-btn w-10 h-10 lg:hidden -ml-2"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
          <JBConXLogo size="sm" variant="dark" tagline={pilot ? 'Pilot' : undefined} className="md:hidden" />

          {current && (
            <nav aria-label="Breadcrumb" className="hidden md:flex items-center gap-1.5 text-[13px] min-w-0">
              <span className="text-slate-400 whitespace-nowrap">{pilot ? 'Pilot Portal' : current.group}</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300 flex-shrink-0" />
              <span className="font-medium text-slate-800 truncate">{current.name}</span>
            </nav>
          )}
        </div>

        <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
          {pilot && (
            <div className="hidden md:flex items-center gap-4 text-[13px] mr-2">
              <span className="hidden lg:inline-flex items-center gap-1.5 text-slate-500">
                <CalendarDays className="w-4 h-4 text-slate-400" /> {today}
              </span>
              {user?.employeeCode && <span className="badge bg-slate-50 text-slate-600 border-slate-200 font-mono">{user.employeeCode}</span>}
            </div>
          )}

          {/* Notification bell: only shown once the backend can deliver notifications */}
          {items.length > 0 && (
            <button className="icon-btn relative" aria-label="Notifications">
              <Bell className="w-[18px] h-[18px]" />
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
            </button>
          )}

          {!pilot && (
            <>
              <div className="hidden sm:flex items-center gap-2.5 pl-3 pr-1">
                <div className="text-right leading-tight">
                  <div className="text-[13px] font-semibold text-slate-900">{user?.name}</div>
                  <div className="text-2xs text-slate-500">{user ? ROLE_LABELS[user.role] : ''}</div>
                </div>
              </div>
              <div className="h-6 w-px bg-slate-200 hidden sm:block" />
              <button onClick={() => setShowPassword(true)} title="Change password" aria-label="Change password" className="icon-btn w-10 h-10 sm:w-9 sm:h-9">
                <KeyRound className="w-[18px] h-[18px]" />
              </button>
            </>
          )}

          {pilot && (
            <span className="avatar w-8 h-8 text-2xs md:hidden" aria-hidden>
              {initials(user?.name)}
            </span>
          )}

          <button
            onClick={() => void signOut(dispatch)}
            title="Sign out"
            aria-label="Sign out"
            className={`icon-btn w-10 h-10 sm:w-9 sm:h-9 hover:!text-rose-600 hover:!bg-rose-50 ${pilot ? 'hidden md:inline-flex' : ''}`}
          >
            <LogOut className="w-[18px] h-[18px]" />
          </button>
        </div>
      </div>
      {showPassword && <ChangePasswordModal onClose={() => setShowPassword(false)} />}
    </header>
  );
};
