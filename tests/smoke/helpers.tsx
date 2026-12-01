import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { store } from '../../src/redux/store';
import { baseApi } from '../../src/redux/services/baseApi';
import { resetAuth } from '../../src/redux/slices/authSlice';
import { AuthGate } from '../../src/features/auth/AuthGate';
import { AppRoutes } from '../../src/routes';
import { ToastHost } from '../../src/components/common/ToastHost';
import { MOCK_CREDENTIALS } from '../../shared/mock/mockMode';

export const TOKEN_KEY = 'jbconx.crm.token';
export const PASSWORD = 'password123';
export const [ADMIN, MANAGER, LEADER] = MOCK_CREDENTIALS.admin;
export const [PILOT] = MOCK_CREDENTIALS.agent;

let currentPath = '';
/** Current router path of the last rendered app. */
export const path = () => currentPath;
const LocationProbe: React.FC = () => {
  currentPath = useLocation().pathname;
  return null;
};

/** The real application (store, auth gate, route table) inside a memory router, against the mock API. */
export const renderApp = (route: string, opts: { withToasts?: boolean } = {}) => {
  store.dispatch(baseApi.util.resetApiState());
  store.dispatch(resetAuth());
  const user = userEvent.setup();
  const utils = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[route]}>
        <AuthGate>
          <AppRoutes />
        </AuthGate>
        <LocationProbe />
        {opts.withToasts && <ToastHost />}
      </MemoryRouter>
    </Provider>
  );
  return { user, store, ...utils };
};

export const signIn = async (ctx: ReturnType<typeof renderApp>, email: string) => {
  await ctx.user.type(await screen.findByLabelText('Work email'), email);
  await ctx.user.type(screen.getByLabelText('Password'), PASSWORD);
  await ctx.user.click(screen.getByRole('button', { name: /sign in/i }));
};

export const mainNav = () => screen.findByRole('navigation', { name: 'Main navigation' });

/** Token for a mock account, for tests that start with a stored session. */
export async function loginToken(email: string): Promise<string> {
  const { mockRequest } = await import('../../shared/mock/mockBackend');
  const r = (await mockRequest({ url: '/auth/login', method: 'POST', body: { email, password: PASSWORD } }, null)) as { data?: { data: { token: string } } };
  if (!r.data) throw new Error(`mock login failed for ${email}`);
  return r.data.data.token;
}

export const settle = (ms = 450) => new Promise((r) => setTimeout(r, ms));
