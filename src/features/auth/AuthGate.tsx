import React, { useEffect, useRef } from 'react';
import { restoreSession } from '@shared/auth/restoreSession';
import { isKnownRole } from '@shared/auth/roles';
import { webTokenStorage } from '@shared/auth/tokenStorage';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import { authApi } from '../../redux/services/authApi';
import { logout, setCredentials, tokenLoaded } from '../../redux/slices/authSlice';
import { Spinner } from '../../components/common/States';

/**
 * Blocks the app until a stored session (if any) has been validated by the server (GET /auth/me).
 * One gate for every role: management users and Pilots share the same application and token store.
 * Which workspace a user may open is decided by the role-aware routes, not here.
 */
export const AuthGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const dispatch = useAppDispatch();
  const status = useAppSelector((s) => s.auth.status);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return; // React StrictMode runs effects twice in development
    started.current = true;
    void restoreSession({
      storage: webTokenStorage,
      onToken: (token) => dispatch(tokenLoaded(token)),
      fetchMe: () => dispatch(authApi.endpoints.getMe.initiate(undefined, { forceRefetch: true })).unwrap(),
      onAuthenticated: (user, token) => {
        if (isKnownRole(user.role)) {
          dispatch(setCredentials({ user, token }));
        } else {
          // A token for a role this frontend does not know must never open the app.
          void webTokenStorage.clear();
          dispatch(logout());
        }
      },
      onAnonymous: () => dispatch(logout()),
    });
  }, [dispatch]);

  if (status === 'restoring') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas">
        <Spinner label="Restoring your session…" />
      </div>
    );
  }
  return <>{children}</>;
};
