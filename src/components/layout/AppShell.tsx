import React, { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { isFieldAgentRole } from '@shared/auth/roles';
import { MOCK_API_ENABLED } from '@shared/mock/mockMode';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { BottomNav } from './BottomNav';
import { navItemFor } from './navigation';
import { PreviewBanner } from '../common/PreviewBanner';
import { ToastHost } from '../common/ToastHost';
import { Spinner } from '../common/States';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import { setMobileNavOpen } from '../../redux/slices/uiSlice';
import { TrackingManager } from '../../features/agent/tracking/TrackingManager';

/**
 * The single application shell for every role.
 *
 *   ┌──────────┬──────────────────────────────┐
 *   │ Sidebar  │ Header                       │   md+: sidebar (rail on tablets for management)
 *   │ (md+)    ├──────────────────────────────┤
 *   │          │ main (scrolls)               │
 *   │          ├──────────────────────────────┤
 *   │          │ BottomNav (phones only)      │   < md: bottom bar + drawer
 *   └──────────┴──────────────────────────────┘
 *
 * Role decides the menu (navigation.ts) and a few header details; Pilots also get the consent-based
 * live-tracking manager, which must run on every Pilot screen.
 */
export const AppShell: React.FC = () => {
  const dispatch = useAppDispatch();
  const { pathname } = useLocation();
  const { user } = useAppSelector((s) => s.auth);
  const pilot = isFieldAgentRole(user?.role);
  const item = navItemFor(pathname);

  // Close the navigation drawer whenever the route changes.
  useEffect(() => {
    dispatch(setMobileNavOpen(false));
  }, [pathname, dispatch]);

  return (
    <div className="flex h-screen h-[100dvh] w-full overflow-hidden bg-canvas">
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <Header />
        <main
          id="main-content"
          className={`flex-1 min-h-0 overflow-y-auto overflow-x-hidden scroll-thin overscroll-contain px-4 pt-5 sm:px-6 lg:px-8 lg:pt-7 ${import.meta.env.DEV && MOCK_API_ENABLED ? 'pb-16' : 'pb-8'}`}
        >
          <div className={`w-full mx-auto ${pilot ? 'max-w-[1280px]' : ''}`}>
            {item && !item.live && <PreviewBanner phase={item.phase} />}
            {pilot && <TrackingManager />}
            <Suspense fallback={<Spinner />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
        <BottomNav />
      </div>
      <ToastHost />
    </div>
  );
};
