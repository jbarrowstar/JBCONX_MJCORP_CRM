import { beforeAll, describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import {
  ADMIN, GEO, TOKEN_KEY, call, loginApi, makeLead, makePerson, mockGeolocation, renderApp, uid,
} from './helpers';

let adminToken: string;
const tag = uid();
let pilot: { id: string; name: string; email: string };
let teamId: string;

beforeAll(async () => {
  adminToken = await loginApi(ADMIN.email, ADMIN.password);
  await call('/settings', { method: 'PATCH', token: adminToken, body: { tracking: { enabled: true } } });
  const t = await call('/teams', { method: 'POST', token: adminToken, body: { name: `Pilot Squad ${tag}` } });
  teamId = t.data.id;
  pilot = await makePerson(adminToken, 'field_agent', `Pilot Mob ${tag}`);
  await call(`/teams/${teamId}/agents`, { method: 'POST', token: adminToken, body: { agentIds: [pilot.id] } });
});

const asPilot = async () => {
  window.localStorage.setItem(TOKEN_KEY, await loginApi(pilot.email));
};

describe('Pilot Mobile Live Tracking & Customer Location Capture', () => {
  it('displays consent sheet for tracking requests, accepts to start GPS sharing, and stops on demand', async () => {
    mockGeolocation('ok', GEO);
    try {
      const reqRes = await call('/tracking/sessions', {
        method: 'POST',
        token: adminToken,
        body: {
          agentId: pilot.id,
          reason: `Route confirmation ${tag}`,
          durationMinutes: 60,
          intervalSeconds: 30,
        },
      });
      const sessionId = reqRes.data.id as string;

      await asPilot();
      const ctx = renderApp('/agent/dashboard');

      const consentDialog = await screen.findByRole('dialog', { name: /Live Location Tracking Request/i });
      expect(within(consentDialog).getByText(`Route confirmation ${tag}`)).toBeInTheDocument();

      await ctx.user.click(within(consentDialog).getByRole('button', { name: /Accept & Share/i }));

      const banner = await screen.findByTestId('active-tracking-banner');
      expect(within(banner).getByText(/Live Tracking Active/i)).toBeInTheDocument();

      // Verify GPS ping landed on real backend
      await waitFor(async () => {
        const trail = await call(`/tracking/sessions/${sessionId}/events`, { token: adminToken });
        expect(trail.data.length).toBeGreaterThanOrEqual(1);
      });

      // Stop tracking from banner
      await ctx.user.click(within(banner).getByRole('button', { name: /^Stop$/i }));
      await waitFor(async () => {
        const list = await call(`/tracking/sessions?agentId=${pilot.id}&status=ended`, { token: adminToken });
        expect(list.data.some((s: { id: string }) => s.id === sessionId)).toBe(true);
      });
    } finally {
      mockGeolocation('unsupported');
    }
  });

  it('captures GPS, confirms on map, and saves customer permanent location on LeadSheet', async () => {
    mockGeolocation('ok', { latitude: 13.0827, longitude: 80.2707, accuracy: 14 });
    try {
      const lead = await makeLead(adminToken, {
        customerName: `LocCust ${tag}`,
        assignedAgentId: pilot.id,
        city: 'Chennai',
        state: 'Tamil Nadu',
      });

      await asPilot();
      const ctx = renderApp('/agent/leads');

      await ctx.user.click(await screen.findByText(`LocCust ${tag}`));
      await ctx.user.click(await screen.findByRole('button', { name: /Save Customer Location/i }));

      const modal = await screen.findByRole('dialog', { name: /Save Customer Location/i });
      await ctx.user.click(within(modal).getByRole('button', { name: /Capture Customer GPS/i }));

      await waitFor(() => {
        expect((within(modal).getByLabelText(/Latitude/i) as HTMLInputElement).value).toBe('13.0827');
      });

      await ctx.user.clear(within(modal).getByLabelText(/Permanent Address/i));
      await ctx.user.type(within(modal).getByLabelText(/Permanent Address/i), '10 Marina Beach Road');
      await ctx.user.click(within(modal).getByRole('checkbox'));
      await ctx.user.click(within(modal).getByRole('button', { name: /Confirm & Save Location/i }));

      expect(await screen.findByText(/Saved Customer Permanent Location/i)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /Open Directions/i })).toHaveAttribute(
        'href',
        expect.stringContaining('13.0827,80.2707'),
      );

      const got = await call(`/leads/${lead.id}`, { token: adminToken });
      expect(got.data.customerLocation).toMatchObject({
        latitude: 13.0827,
        longitude: 80.2707,
        permanentAddress: '10 Marina Beach Road',
        source: 'gps',
      });
    } finally {
      mockGeolocation('unsupported');
    }
  });
});
