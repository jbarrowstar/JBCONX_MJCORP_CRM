import { beforeAll, describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import {
  ADMIN, TOKEN_KEY, call, loginApi, makeLead, renderApp, seedWorld, type World,
} from './helpers';

let w: World;
let adminToken: string;

beforeAll(async () => {
  w = await seedWorld();
  adminToken = await loginApi(ADMIN.email, ADMIN.password);
  await call('/settings', { method: 'PATCH', token: adminToken, body: { tracking: { enabled: true } } });
});

const asAdmin = () => window.sessionStorage.setItem(TOKEN_KEY, adminToken);

describe('CRM Enhancements UI Integration (Campaigns, Meta, Pipeline, Excel, Location, Tracking)', () => {
  it('creates a marketing campaign and reflects it on the Campaigns page and Reports tab', async () => {
    asAdmin();
    const ctx = renderApp('/admin/campaigns');

    const newBtn = await screen.findByRole('button', { name: /New Campaign/i });
    await ctx.user.click(newBtn);

    const dialog = await screen.findByRole('dialog');
    const campName = `Winter Meta Campaign ${w.tag}`;
    await ctx.user.type(within(dialog).getByLabelText(/Campaign name/i), campName);
    await ctx.user.selectOptions(within(dialog).getByLabelText(/Platform/i), 'instagram');
    await ctx.user.type(within(dialog).getByLabelText(/External Campaign ID/i), `ext_cmp_${w.tag}`);
    await ctx.user.click(within(dialog).getByRole('button', { name: /Create campaign/i }));

    expect(await screen.findByText(campName)).toBeInTheDocument();

    // Seed a lead linked to this campaign and inspect Reports -> Campaigns
    const camps = await call(`/campaigns?search=${w.tag}`, { token: adminToken });
    const campId = camps.data[0].id as string;
    await makeLead(adminToken, {
      customerName: `CampLead ${w.tag}`,
      assignedAgentId: w.agent.id,
      leadSource: 'Instagram',
      socialPlatform: 'instagram',
      campaignId: campId,
      campaignName: campName,
    });

    ctx.unmount();
    renderApp('/admin/reports');
    await ctx.user.click(await screen.findByRole('tab', { name: 'Campaigns' }));
    const table = await screen.findByTestId('campaign-report');
    expect(await within(table).findByText(campName)).toBeInTheDocument();
  });

  it('configures Meta integration securely without exposing secrets in rendered UI', async () => {
    asAdmin();
    const ctx = renderApp('/admin/integrations');

    const appInput = await screen.findByLabelText(/Meta App ID/i);
    await ctx.user.clear(appInput);
    await ctx.user.type(appInput, `app_${w.tag}`);
    await ctx.user.type(screen.getByLabelText(/App Secret/i), 'secret-val-999');
    await ctx.user.type(screen.getByLabelText(/Webhook Verify Token/i), 'verify-val-999');
    await ctx.user.click(screen.getByRole('button', { name: /Save Integration Configuration/i }));

    expect(await screen.findByText(/configuration saved securely/i)).toBeInTheDocument();
    expect(document.body.textContent).not.toContain('secret-val-999');
    expect(document.body.textContent).not.toContain('verify-val-999');
    expect(screen.getByText(/\/integrations\/meta\/webhook/)).toBeInTheDocument();
  });

  it('moves leads on the Kanban pipeline, opens Customer Location modal, and opens Excel modal', async () => {
    const lead = await makeLead(adminToken, {
      customerName: `PipeCust ${w.tag}`,
      assignedAgentId: w.agent.id,
      leadSource: 'Facebook',
      socialPlatform: 'facebook',
    });

    asAdmin();
    const ctx = renderApp('/admin/pipeline');

    const cardCustomer = await screen.findByText(`PipeCust ${w.tag}`);
    const card = cardCustomer.closest('article')!;
    await ctx.user.click(within(card).getByRole('button', { name: /Move/i }));

    const moveDialog = await screen.findByRole('dialog');
    await ctx.user.selectOptions(within(moveDialog).getByLabelText(/Target Pipeline Stage/i), 'follow_up');
    await ctx.user.type(within(moveDialog).getByLabelText(/Remarks/i), 'Scheduled callback');
    await ctx.user.click(within(moveDialog).getByRole('button', { name: /Update Stage/i }));

    await waitFor(async () => {
      const col = await screen.findByRole('region', { name: /Follow-up stage/i }).catch(() => null);
      if (col) expect(within(col).getByText(`PipeCust ${w.tag}`)).toBeInTheDocument();
      const got = await call(`/leads/${lead.id}`, { token: adminToken });
      expect(got.data.pipelineStage).toBe('follow_up');
    });

    // Open lead drawer and save Customer Permanent Location manually
    await ctx.user.click(await screen.findByText(`PipeCust ${w.tag}`));
    const [saveLocBtn] = await screen.findAllByRole('button', { name: /Save Customer Location/i });
    await ctx.user.click(saveLocBtn);

    const locDialog = await screen.findByRole('dialog', { name: /Save Customer Location/i });
    await ctx.user.type(within(locDialog).getByLabelText(/Latitude/i), '12.9716');
    await ctx.user.type(within(locDialog).getByLabelText(/Longitude/i), '77.5946');
    await ctx.user.type(within(locDialog).getByLabelText(/Permanent Address/i), '45 Residency Road, Bengaluru');
    await ctx.user.type(within(locDialog).getByLabelText(/Postal Code/i), '560025');
    await ctx.user.click(within(locDialog).getByRole('checkbox'));
    await ctx.user.click(within(locDialog).getByRole('button', { name: /Confirm & Save Location/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: /Save Customer Location/i })).not.toBeInTheDocument();
    });

    const leadDrawer = await screen.findByRole('dialog', { name: /Lead details/i });
    expect(await within(leadDrawer).findByText(/45 Residency Road, Bengaluru/)).toBeInTheDocument();
    expect(within(leadDrawer).getByRole('link', { name: /Open Directions/i })).toHaveAttribute(
      'href',
      expect.stringContaining('12.9716,77.5946'),
    );

    // Open Excel Export/Import modal
    await ctx.user.click(screen.getByRole('button', { name: /^Excel$/i }));
    const xlDialog = await screen.findByRole('dialog', { name: /Customer Leads — Excel/i });
    expect(within(xlDialog).getByRole('button', { name: /Download \.xlsx/i })).toBeInTheDocument();
  });

  it('connects Field Tracking page to real /tracking APIs and displays Pilot live pings', async () => {
    asAdmin();
    const ctx = renderApp('/admin/tracking');

    await ctx.user.click(await screen.findByRole('button', { name: /Request Tracking Session/i }));
    const reqDialog = await screen.findByRole('dialog', { name: /Request Pilot Tracking Session/i });
    const pilotSelect = within(reqDialog).getByLabelText(/^Pilot \*/i);
    await ctx.user.selectOptions(
      pilotSelect,
      await within(pilotSelect).findByRole('option', { name: new RegExp(w.agent.name) }),
    );
    await ctx.user.type(within(reqDialog).getByLabelText(/Reason shown to Pilot/i), `Visit verification ${w.tag}`);
    await ctx.user.click(within(reqDialog).getByRole('button', { name: /Send Tracking Request/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: /Request Pilot Tracking Session/i })).not.toBeInTheDocument();
    });

    const histTable = await screen.findByRole('table');
    expect(await within(histTable).findByText(`Visit verification ${w.tag}`)).toBeInTheDocument();

    // Simulate Pilot accepting and posting location ping via real API
    const pilotToken = await loginApi(w.agent.email);
    const mine = await call('/tracking/sessions/mine', { token: pilotToken });
    const session = mine.data.find((s: { reason: string }) => s.reason === `Visit verification ${w.tag}`);
    expect(session).toBeDefined();
    await call(`/tracking/sessions/${session.id}/accept`, { method: 'POST', token: pilotToken });
    await call('/tracking/events', {
      method: 'POST',
      token: pilotToken,
      body: {
        sessionId: session.id,
        events: [{
          latitude: 12.9611,
          longitude: 77.6012,
          accuracy: 10,
          address: 'MG Road Junction',
          recordedAt: new Date().toISOString(),
        }],
      },
    });

    ctx.unmount();
    renderApp('/admin/tracking');
    expect(await screen.findByText(/MG Road Junction/i)).toBeInTheDocument();
  });
});
