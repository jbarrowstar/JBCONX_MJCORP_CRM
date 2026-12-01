import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import type { UserRole } from '@shared/types';
import { homePathFor } from '@shared/auth/roles';
import { useAppSelector } from '../../redux/hooks';

/**
 * Route guard: must be signed in, and (optionally) hold one of the given roles.
 * A signed-in user without the role is sent to their own home (management dashboard or Pilot dashboard),
 * so a Pilot never sees management screens and management users never land in the Pilot workspace.
 */
export const RequireRole: React.FC<{ roles?: UserRole[]; children?: React.ReactNode }> = ({ roles, children }) => {
  const { user, status, signedOutByUser } = useAppSelector((s) => s.auth);
  const location = useLocation();

  if (status !== 'authenticated' || !user) {
    // Remember the requested page so the user returns to it after signing in, except after an explicit
    // sign-out: the next person to sign in on this device starts on their own home page.
    return <Navigate to="/login" replace state={signedOutByUser ? undefined : { from: location.pathname + location.search }} />;
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={homePathFor(user.role)} replace />;
  }
  return <>{children ?? <Outlet />}</>;
};
