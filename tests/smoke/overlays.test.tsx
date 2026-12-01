import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ADMIN, MANAGER, PILOT, TOKEN_KEY, loginToken, mainNav, path, renderApp, settle, signIn } from './helpers';

const signedInAs = async (email: string, route: string, storage: Storage = window.sessionStorage) => {
  storage.setItem(TOKEN_KEY, await loginToken(email));
  return renderApp(route);
};

describe('Change password dialog (regression: it was laid out inside the blurred header and clipped)', () => {
  it('renders in <body>, outside the header, as a modal dialog with its actions in the pinned action row', async () => {
    const ctx = await signedInAs(ADMIN.email, '/admin/dashboard');
    await mainNav();
    const opener = screen.getByRole('button', { name: 'Change password' });
    await ctx.user.click(opener);
    const dialog = await screen.findByRole('dialog', { name: 'Change password' });

    // Portalled: the overlay is a direct child of <body>, never a descendant of the header (backdrop-filter
    // ancestors become the containing block of position:fixed elements).
    expect(dialog.closest('header')).toBeNull();
    expect(dialog.closest('[data-overlay]')?.parentElement).toBe(document.body);
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog.className).toContain('overlay-panel'); // viewport-capped height (dvh, safe areas)

    // Header, scrolling body and pinned actions.
    const body = dialog.querySelector('.modal-body');
    expect(body).not.toBeNull();
    const actions = dialog.querySelector('.modal-actions') as HTMLElement;
    expect(actions).not.toBeNull();
    expect(within(actions).getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    expect(within(actions).getByRole('button', { name: 'Change password' })).toBeInTheDocument();

    // Fields are labelled and in order.
    const labels = ['Current password', 'New password', 'Confirm new password'];
    labels.forEach((l) => expect(within(dialog).getByLabelText(l)).toHaveAttribute('type', 'password'));
    expect(within(dialog).getByLabelText('New password')).toHaveAttribute('aria-describedby', 'cp-new-hint');
  });

  it('moves focus into the dialog, locks background scrolling and restores both on close', async () => {
    const ctx = await signedInAs(ADMIN.email, '/admin/dashboard');
    await mainNav();
    const main = document.getElementById('main-content')!;
    const opener = screen.getByRole('button', { name: 'Change password' });
    await ctx.user.click(opener);
    const dialog = await screen.findByRole('dialog', { name: 'Change password' });
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');
    expect(main.style.overflow).toBe('hidden');

    await ctx.user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(document.body.style.overflow).toBe('');
    expect(main.style.overflow).toBe('');
    expect(document.activeElement).toBe(opener);
  });

  it('validates on the client and closes with Cancel without calling the server', async () => {
    const ctx = await signedInAs(ADMIN.email, '/admin/dashboard');
    await mainNav();
    await ctx.user.click(screen.getByRole('button', { name: 'Change password' }));
    const dialog = await screen.findByRole('dialog', { name: 'Change password' });
    await ctx.user.click(within(dialog).getByRole('button', { name: 'Change password' }));
    expect(await within(dialog).findByText('Enter your current password')).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Current password')).toHaveAttribute('aria-invalid', 'true');

    await ctx.user.type(within(dialog).getByLabelText('Current password'), 'password123');
    await ctx.user.type(within(dialog).getByLabelText('New password'), 'BrandNew2026x');
    await ctx.user.type(within(dialog).getByLabelText('Confirm new password'), 'Different2026x');
    await ctx.user.click(within(dialog).getByRole('button', { name: 'Change password' }));
    expect(await within(dialog).findByText('Passwords do not match')).toBeInTheDocument();

    await ctx.user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('changes the password through the API and keeps the session (mock API)', async () => {
    const ctx = await signedInAs(MANAGER.email, '/admin/dashboard');
    await mainNav();
    await ctx.user.click(screen.getByRole('button', { name: 'Change password' }));
    const dialog = await screen.findByRole('dialog', { name: 'Change password' });
    await ctx.user.type(within(dialog).getByLabelText('Current password'), 'password123');
    await ctx.user.type(within(dialog).getByLabelText('New password'), 'BrandNew2026x');
    await ctx.user.type(within(dialog).getByLabelText('Confirm new password'), 'BrandNew2026x');
    await ctx.user.click(within(dialog).getByRole('button', { name: 'Change password' }));
    expect(await screen.findByText(/Password changed/)).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(ctx.store.getState().auth.status).toBe('authenticated');
  });
});

describe('stacked overlays', () => {
  it('Escape closes only the top-most overlay (dialog over the lead drawer), then the drawer', async () => {
    const ctx = await signedInAs(ADMIN.email, '/admin/leads');
    const rows = await screen.findAllByTestId('lead-row');
    await ctx.user.click(within(rows[0]).getAllByRole('button')[0]);
    const drawer = await screen.findByRole('dialog', { name: 'Lead details' });
    expect(drawer.closest('[data-overlay]')?.parentElement).toBe(document.body);
    await ctx.user.click(await within(drawer).findByRole('button', { name: /Change status/ }));
    await screen.findByRole('dialog', { name: /Change status/ });

    await ctx.user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /Change status/ })).not.toBeInTheDocument());
    expect(screen.getByRole('dialog', { name: 'Lead details' })).toBeInTheDocument();
    expect(document.body.style.overflow).toBe('hidden'); // still locked by the drawer

    await ctx.user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Lead details' })).not.toBeInTheDocument());
    expect(document.body.style.overflow).toBe('');
  });

  it('Pilot bottom sheets use the same overlay behaviour', async () => {
    const ctx = await signedInAs(PILOT.email, '/agent/leads', window.localStorage);
    await screen.findByRole('heading', { name: 'My leads' });
    await ctx.user.click(await screen.findByRole('button', { name: /New lead/ }));
    const sheet = await screen.findByRole('dialog', { name: 'New lead' });
    expect(sheet.closest('[data-overlay]')?.parentElement).toBe(document.body);
    expect(sheet.querySelector('.modal-actions')).not.toBeNull();
    await ctx.user.click(within(sheet).getByRole('button', { name: 'Create lead' }));
    expect(await within(sheet).findByText('Enter the customer name')).toBeInTheDocument();
    await ctx.user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});

describe('navigation and session regressions', () => {
  it('after an explicit sign-out the next user starts on their own home, not the previous user\'s page', async () => {
    const ctx = await signedInAs(ADMIN.email, '/admin/teams');
    await screen.findByRole('heading', { name: 'Team Management' });
    await ctx.user.click(screen.getByTitle('Sign out'));
    await screen.findByLabelText('Work email');
    await settle();
    await signIn(ctx, MANAGER.email);
    await waitFor(() => expect(path()).toBe('/admin/dashboard'));
  });

  it('phone bottom navigation: management gets 4 destinations + More, Pilots get their 5 screens', async () => {
    const m = await signedInAs(MANAGER.email, '/admin/dashboard');
    const quick = await screen.findByRole('navigation', { name: 'Quick navigation' });
    expect(within(quick).getAllByRole('link').map((a) => a.textContent)).toEqual(['Home', 'Leads', 'Follow-ups', 'Visits']);
    await m.user.click(within(quick).getByRole('button', { name: 'More navigation' }));
    const menu = await screen.findByRole('navigation', { name: 'Menu' });
    expect(within(menu).getByText('Staff Management')).toBeInTheDocument();
    m.unmount();
    await settle();
    window.sessionStorage.clear();

    await signedInAs(PILOT.email, '/agent/dashboard', window.localStorage);
    const quick2 = await screen.findByRole('navigation', { name: 'Quick navigation' });
    expect(within(quick2).getAllByRole('link').map((a) => a.textContent)).toEqual(['Home', 'Leads', 'Attendance', 'Visits', 'Profile']);
    expect(within(quick2).queryByRole('button', { name: 'More navigation' })).toBeNull();
  });

  it('Settings is a preview: saving says so instead of claiming the backend was updated', async () => {
    const ctx = await signedInAs(ADMIN.email, '/admin/settings');
    await screen.findByRole('heading', { name: 'System Settings' });
    await ctx.user.click(screen.getByRole('button', { name: /Save System Settings/ }));
    expect(await screen.findByText(/Preview only: these settings are not saved yet/)).toBeInTheDocument();
  });
});
