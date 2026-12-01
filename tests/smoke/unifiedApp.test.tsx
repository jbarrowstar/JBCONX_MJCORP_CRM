import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ADMIN, LEADER, MANAGER, PILOT, TOKEN_KEY, loginToken, mainNav, path, renderApp, settle, signIn } from './helpers';

describe('one application, one sign-in for every role', () => {
  it('anonymous users see the unified login page, whichever workspace they asked for', async () => {
    renderApp('/admin/dashboard');
    expect(await screen.findByRole('heading', { name: /sign in to your workspace/i })).toBeInTheDocument();
    await settle(100);
    renderApp('/agent/dashboard');
    expect((await screen.findAllByRole('heading', { name: /sign in to your workspace/i })).length).toBeGreaterThan(0);
  });

  it.each([
    [ADMIN.email, 'Super Admin', true],
    [MANAGER.email, 'Marketing Manager', true],
    [LEADER.email, 'Team Leader', false],
  ])('%s lands on the management dashboard with role-aware navigation', async (email, roleLabel, seesSettings) => {
    const ctx = renderApp('/login');
    await signIn(ctx, email);
    const nav = await mainNav();
    await waitFor(() => expect(path()).toBe('/admin/dashboard'));
    expect(screen.getByText(roleLabel)).toBeInTheDocument();
    expect(within(nav).getByText('Staff Management')).toBeInTheDocument();
    expect(within(nav).queryByText('My leads')).not.toBeInTheDocument();
    if (seesSettings) expect(within(nav).getByText('Settings')).toBeInTheDocument();
    else expect(within(nav).queryByText('Settings')).not.toBeInTheDocument();
    // management sessions stay tab-only unless "keep me signed in" is ticked
    expect(window.sessionStorage.getItem(TOKEN_KEY)).toBeTruthy();
    expect(window.localStorage.getItem(TOKEN_KEY)).toBeNull();
  });

  it('a Pilot signs in on the same page and gets the Pilot workspace (remembered on the device)', async () => {
    const ctx = renderApp('/login');
    await signIn(ctx, PILOT.email);
    expect(await screen.findByText(/^Welcome, /)).toBeInTheDocument();
    await waitFor(() => expect(path()).toBe('/agent/dashboard'));
    const nav = await mainNav();
    for (const item of ['Home', 'My leads', 'Attendance', 'Customer visits', 'My profile']) {
      expect(within(nav).getByText(item)).toBeInTheDocument();
    }
    expect(within(nav).queryByText('Staff Management')).not.toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Quick navigation' })).toBeInTheDocument();
    expect(window.localStorage.getItem(TOKEN_KEY)).toBeTruthy();
  });
});

describe('role-aware route protection', () => {
  it('a Pilot never opens management screens', async () => {
    const ctx = renderApp('/admin/staff');
    await signIn(ctx, PILOT.email);
    await waitFor(() => expect(path()).toBe('/agent/dashboard'));
    expect(screen.queryByRole('heading', { name: 'Staff Management' })).not.toBeInTheDocument();
  });

  it('management users never land in the Pilot workspace', async () => {
    const ctx = renderApp('/agent/attendance');
    await signIn(ctx, MANAGER.email);
    await waitFor(() => expect(path()).toBe('/admin/dashboard'));
  });

  it('after sign-in a user returns to the page they asked for when it belongs to their workspace', async () => {
    const ctx = renderApp('/admin/teams');
    await signIn(ctx, ADMIN.email);
    await waitFor(() => expect(path()).toBe('/admin/teams'));
    expect(await screen.findByRole('heading', { name: 'Team Management' })).toBeInTheDocument();
  });

  it('a Team Leader is redirected away from Settings', async () => {
    const ctx = renderApp('/login');
    await signIn(ctx, LEADER.email);
    await mainNav();
    ctx.unmount();
    await settle();
    renderApp('/admin/settings');
    await waitFor(() => expect(path()).toBe('/admin/dashboard'));
  });

  it('former Pilot-app URLs still work', async () => {
    window.localStorage.setItem(TOKEN_KEY, await loginToken(PILOT.email));
    renderApp('/leads');
    await waitFor(() => expect(path()).toBe('/agent/leads'));
    expect(await screen.findByRole('heading', { name: 'My leads' })).toBeInTheDocument();
  });

  it('restores a stored Pilot session and opens the Pilot screen directly', async () => {
    window.localStorage.setItem(TOKEN_KEY, await loginToken(PILOT.email));
    renderApp('/agent/profile');
    expect(await screen.findByRole('heading', { name: 'My profile' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Work email')).not.toBeInTheDocument();
  });
});

describe('sign out', () => {
  it('clears the session for management and Pilot users alike', async () => {
    for (const email of [MANAGER.email, PILOT.email]) {
      const ctx = renderApp('/login');
      await signIn(ctx, email);
      await mainNav();
      await ctx.user.click(screen.getByTitle('Sign out'));
      expect(await screen.findByLabelText('Work email')).toBeInTheDocument();
      expect(window.localStorage.getItem(TOKEN_KEY)).toBeNull();
      expect(window.sessionStorage.getItem(TOKEN_KEY)).toBeNull();
      ctx.unmount();
      await settle();
    }
  });
});
