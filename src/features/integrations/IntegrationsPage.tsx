import React, { useEffect, useState } from 'react';
import {
  CheckCircle2, Copy, RefreshCw, ShieldCheck, Share2, Wifi, WifiOff, AlertTriangle,
} from 'lucide-react';
import { formatDateTime } from '@shared/api/crm';
import { errorMessage } from '@shared/api/errors';
import { Pagination } from '../../components/common/Pagination';
import { EmptyState, ErrorState, InlineError, Spinner } from '../../components/common/States';
import { useAppDispatch } from '../../redux/hooks';
import { pushToast } from '../../redux/slices/toastSlice';
import { API_BASE_URL } from '../../redux/services/baseApi';
import {
  useGetMetaIntegrationQuery,
  useGetPublicSettingsQuery,
  useListWebhookLogsQuery,
  useSyncMetaFormsMutation,
  useTestMetaConnectionMutation,
  useUpdateMetaIntegrationMutation,
} from '../../redux/services/crmApi';
import { useListTeamsQuery } from '../../redux/services/teamApi';

const STATUS_PILL: Record<string, string> = {
  connected: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  disconnected: 'bg-slate-100 text-slate-600 border-slate-200',
  error: 'bg-rose-50 text-rose-700 border-rose-200',
};

const LOG_PILL: Record<string, string> = {
  processed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  duplicate: 'bg-amber-50 text-amber-800 border-amber-200',
  ignored: 'bg-slate-100 text-slate-600 border-slate-200',
  received: 'bg-sky-50 text-sky-700 border-sky-200',
  failed: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const IntegrationsPage: React.FC = () => {
  const dispatch = useAppDispatch();

  const { data: config, isLoading, error, refetch } = useGetMetaIntegrationQuery();
  const { data: settings } = useGetPublicSettingsQuery();
  const { data: teams } = useListTeamsQuery({ isActive: true, limit: 100 });

  const [logPage, setLogPage] = useState(1);
  const [logStatus, setLogStatus] = useState('');
  const [logPlatform, setLogPlatform] = useState('');
  const logsQuery = useListWebhookLogsQuery({
    page: logPage,
    limit: 12,
    ...(logStatus && { status: logStatus as 'processed' | 'duplicate' | 'ignored' | 'failed' | 'received' }),
    ...(logPlatform && { platform: logPlatform as 'facebook' | 'instagram' | 'other' }),
  });

  const [updateMeta, saveState] = useUpdateMetaIntegrationMutation();
  const [testMeta, testState] = useTestMetaConnectionMutation();
  const [syncMeta, syncState] = useSyncMetaFormsMutation();

  const [enabled, setEnabled] = useState(false);
  const [appId, setAppId] = useState('');
  const [appSecret, setAppSecret] = useState('');
  const [verifyToken, setVerifyToken] = useState('');
  const [pageAccessToken, setPageAccessToken] = useState('');
  const [pageId, setPageId] = useState('');
  const [pageName, setPageName] = useState('');
  const [instagramAccountId, setInstagramAccountId] = useState('');
  const [graphApiVersion, setGraphApiVersion] = useState('v21.0');
  const [formIdsText, setFormIdsText] = useState('');
  const [defaultTeamId, setDefaultTeamId] = useState('');
  const [defaultLeadSource, setDefaultLeadSource] = useState('Facebook');
  const [autoAssign, setAutoAssign] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!config) return;
    setEnabled(config.enabled);
    setAppId(config.appId);
    setPageId(config.pageId);
    setPageName(config.pageName);
    setInstagramAccountId(config.instagramAccountId);
    setGraphApiVersion(config.graphApiVersion || 'v21.0');
    setFormIdsText(config.formIds.join(', '));
    setDefaultTeamId(config.defaultTeamId ?? '');
    setDefaultLeadSource(config.defaultLeadSource || 'Facebook');
    setAutoAssign(config.autoAssign);
    setAppSecret('');
    setVerifyToken('');
    setPageAccessToken('');
  }, [config]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const formIds = formIdsText.split(',').map((s) => s.trim()).filter(Boolean);
    const body: Record<string, unknown> = {
      enabled,
      appId: appId.trim(),
      pageId: pageId.trim(),
      pageName: pageName.trim(),
      instagramAccountId: instagramAccountId.trim(),
      graphApiVersion: graphApiVersion.trim() || 'v21.0',
      formIds,
      defaultTeamId: defaultTeamId || null,
      defaultLeadSource,
      autoAssign,
    };
    if (appSecret.trim()) body.appSecret = appSecret.trim();
    if (verifyToken.trim()) body.verifyToken = verifyToken.trim();
    if (pageAccessToken.trim()) body.pageAccessToken = pageAccessToken.trim();

    try {
      await updateMeta(body).unwrap();
      setAppSecret('');
      setVerifyToken('');
      setPageAccessToken('');
      dispatch(pushToast('success', 'Meta Lead Ads configuration saved securely on server.'));
    } catch (err) {
      setFormError(errorMessage(err));
    }
  };

  const handleTest = async () => {
    try {
      const updated = await testMeta().unwrap();
      dispatch(
        pushToast(
          updated.connectionStatus === 'connected' ? 'success' : 'error',
          updated.connectionStatus === 'connected'
            ? `Connected to Meta Page${updated.pageName ? ` (${updated.pageName})` : ''}.`
            : updated.lastError || 'Meta Graph API check failed.',
        ),
      );
    } catch (err) {
      dispatch(pushToast('error', errorMessage(err)));
    }
  };

  const handleSync = async () => {
    try {
      const res = await syncMeta().unwrap();
      dispatch(pushToast('success', `Synced ${res.created} new lead(s), ${res.duplicates} duplicate(s) skipped.`));
    } catch (err) {
      dispatch(pushToast('error', errorMessage(err)));
    }
  };

  const handleResetSecrets = async () => {
    try {
      await updateMeta({ resetCredentials: true, enabled: false }).unwrap();
      dispatch(pushToast('info', 'Stored Meta credentials cleared.'));
    } catch (err) {
      dispatch(pushToast('error', errorMessage(err)));
    }
  };

  if (isLoading) return <div className="page"><Spinner label="Loading Meta & social integration settings…" /></div>;
  if (error || !config) return <div className="page"><ErrorState message={errorMessage(error)} onRetry={refetch} /></div>;

  const webhookUrl = `${API_BASE_URL.replace(/\/$/, '')}${config.webhookPath.replace(/^\/api\/v1/, '')}`;
  const leadSources = settings?.operational.leadSources ?? ['Facebook', 'Instagram', 'Google Ads', 'Website', 'WhatsApp', 'Referral', 'Direct Enquiry', 'Other'];

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <p className="page-eyebrow">Integrations</p>
          <h1 className="page-title">Meta &amp; Social Lead Integration</h1>
          <p className="page-subtitle">Connect official Facebook &amp; Instagram Lead Ads via Meta Graph API &amp; signed webhooks.</p>
        </div>
        <div className="page-actions">
          <button type="button" onClick={handleTest} disabled={testState.isLoading} className="btn btn-secondary">
            <ShieldCheck className="w-4 h-4" /> {testState.isLoading ? 'Testing…' : 'Test Connection'}
          </button>
          <button type="button" onClick={handleSync} disabled={syncState.isLoading || !config.hasPageAccessToken} className="btn btn-primary">
            <RefreshCw className={`w-4 h-4 ${syncState.isLoading ? 'animate-spin' : ''}`} />
            {syncState.isLoading ? 'Syncing…' : 'Sync Forms Now'}
          </button>
        </div>
      </div>

      {/* Status overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card card-pad">
          <p className="metric-label">Connection Status</p>
          <div className="mt-2 flex items-center gap-2">
            {config.connectionStatus === 'connected' ? <Wifi className="w-4 h-4 text-emerald-600" /> : <WifiOff className="w-4 h-4 text-slate-400" />}
            <span className={`badge capitalize ${STATUS_PILL[config.connectionStatus]}`}>{config.connectionStatus}</span>
            <span className="badge bg-slate-50 text-slate-600 border-slate-200">{config.enabled ? 'Enabled' : 'Disabled'}</span>
          </div>
          {config.pageName && <p className="text-xs text-slate-500 mt-2">Page: {config.pageName}</p>}
        </div>
        <div className="card card-pad">
          <p className="metric-label">Last Synchronization</p>
          <p className="text-sm font-semibold text-slate-900 mt-2">{formatDateTime(config.lastSyncedAt)}</p>
          <p className="text-xs text-slate-500 mt-1">{config.formIds.length} configured form ID(s)</p>
        </div>
        <div className="card card-pad">
          <p className="metric-label">Last Webhook Event</p>
          <p className="text-sm font-semibold text-slate-900 mt-2">{formatDateTime(config.lastWebhookAt)}</p>
          <p className="text-xs text-slate-500 mt-1">Signed SHA-256 verification</p>
        </div>
        <div className="card card-pad">
          <p className="metric-label">Webhook Callback URL</p>
          <div className="mt-2 flex items-center gap-2">
            <code className="text-[11px] bg-slate-50 border border-slate-200 rounded px-2 py-1 truncate flex-1">{webhookUrl}</code>
            <button
              type="button"
              className="icon-btn w-7 h-7"
              title="Copy webhook URL"
              onClick={() => {
                void navigator.clipboard?.writeText(webhookUrl);
                dispatch(pushToast('info', 'Webhook URL copied.'));
              }}
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {config.lastError && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-[13px] text-rose-800 flex items-start gap-2.5" role="alert">
          <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0 text-rose-600" />
          <div>
            <p className="font-semibold">Last Meta Integration Error</p>
            <p className="mt-0.5">{config.lastError}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={handleSave} className="lg:col-span-2 card card-pad space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="card-title">Meta Graph API Credentials &amp; Lead Routing</h2>
              <p className="card-subtitle">All secrets are encrypted with AES-256-GCM server-side and never returned to the browser.</p>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
              <input type="checkbox" className="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
              Integration Active
            </label>
          </div>

          <InlineError message={formError} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label" htmlFor="meta-app-id">Meta App ID</label>
              <input id="meta-app-id" className="control w-full font-mono text-xs" value={appId} onChange={(e) => setAppId(e.target.value)} placeholder="123456789012345" />
            </div>
            <div>
              <label className="label" htmlFor="meta-version">Graph API Version</label>
              <input id="meta-version" className="control w-full font-mono text-xs" value={graphApiVersion} onChange={(e) => setGraphApiVersion(e.target.value)} placeholder="v21.0" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label" htmlFor="meta-secret">
                App Secret {config.hasAppSecret && <span className="text-emerald-600 font-normal">(stored on server)</span>}
              </label>
              <input
                id="meta-secret"
                type="password"
                autoComplete="new-password"
                className="control w-full"
                value={appSecret}
                onChange={(e) => setAppSecret(e.target.value)}
                placeholder={config.hasAppSecret ? '•••••••• (leave blank to keep existing)' : 'Enter Meta App Secret'}
              />
            </div>
            <div>
              <label className="label" htmlFor="meta-verify">
                Webhook Verify Token {config.hasVerifyToken && <span className="text-emerald-600 font-normal">(stored on server)</span>}
              </label>
              <input
                id="meta-verify"
                type="password"
                autoComplete="new-password"
                className="control w-full"
                value={verifyToken}
                onChange={(e) => setVerifyToken(e.target.value)}
                placeholder={config.hasVerifyToken ? '•••••••• (leave blank to keep existing)' : 'Enter custom Verify Token'}
              />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="meta-token">
              Page Access Token {config.hasPageAccessToken && <span className="text-emerald-600 font-normal">(stored on server)</span>}
            </label>
            <input
              id="meta-token"
              type="password"
              autoComplete="new-password"
              className="control w-full font-mono text-xs"
              value={pageAccessToken}
              onChange={(e) => setPageAccessToken(e.target.value)}
              placeholder={config.hasPageAccessToken ? '•••••••• (leave blank to keep existing)' : 'Paste long-lived Meta Page Access Token'}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label" htmlFor="meta-page-id">Facebook Page ID</label>
              <input id="meta-page-id" className="control w-full font-mono text-xs" value={pageId} onChange={(e) => setPageId(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="meta-page-name">Page Name</label>
              <input id="meta-page-name" className="control w-full" value={pageName} onChange={(e) => setPageName(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="meta-ig-id">Instagram Business Account ID</label>
              <input id="meta-ig-id" className="control w-full font-mono text-xs" value={instagramAccountId} onChange={(e) => setInstagramAccountId(e.target.value)} />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="meta-forms">Lead Form IDs (comma-separated, optional for manual sync)</label>
            <input id="meta-forms" className="control w-full font-mono text-xs" value={formIdsText} onChange={(e) => setFormIdsText(e.target.value)} placeholder="998877665544, 112233445566" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className="label" htmlFor="meta-team">Default Team</label>
              <select id="meta-team" className="control w-full" value={defaultTeamId} onChange={(e) => setDefaultTeamId(e.target.value)}>
                <option value="">No default team</option>
                {teams?.items.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="meta-source">Fallback Lead Source</label>
              <select id="meta-source" className="control w-full" value={defaultLeadSource} onChange={(e) => setDefaultLeadSource(e.target.value)}>
                {leadSources.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input type="checkbox" className="checkbox" checked={autoAssign} onChange={(e) => setAutoAssign(e.target.checked)} />
                Auto-assign inbound leads to team Pilots
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
            <button type="button" onClick={handleResetSecrets} disabled={saveState.isLoading} className="btn btn-ghost btn-sm text-rose-600">
              Clear stored secrets
            </button>
            <button type="submit" disabled={saveState.isLoading} className="btn btn-primary">
              {saveState.isLoading ? 'Saving…' : 'Save Integration Configuration'}
            </button>
          </div>
        </form>

        <div className="card card-pad space-y-4">
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-brand-600" />
            <h2 className="card-title">Official Meta Setup Checklist</h2>
          </div>
          <ol className="space-y-2.5 text-xs text-slate-600 list-decimal pl-4">
            <li>Create a Meta App with <strong>leads_retrieval</strong>, <strong>pages_show_list</strong>, and <strong>pages_manage_metadata</strong> permissions.</li>
            <li>Paste App ID, App Secret, Page Access Token, and Verify Token on this form and enable integration.</li>
            <li>In Meta App Dashboard → Webhooks (Page object), set Callback URL to the webhook URL above and subscribe to <code className="font-mono">leadgen</code>.</li>
            <li>All incoming payloads are verified using <code className="font-mono">X-Hub-Signature-256</code> HMAC-SHA256 before querying Graph API.</li>
            <li>Retries and duplicate normalized mobile numbers are safely deduplicated without overwriting customer history.</li>
          </ol>
          <div className="rounded-lg bg-emerald-50/70 border border-emerald-200 p-3 text-xs text-emerald-800 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>CRM database remains the primary system of truth for every social lead &amp; campaign attribute.</span>
          </div>
        </div>
      </div>

      {/* Webhook & Sync Logs */}
      <section className="card">
        <div className="toolbar sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="card-title">Webhook &amp; Synchronization Logs</h2>
            <p className="card-subtitle">Audit trail of webhook verifications, Lead Ads deliveries, retries, and Graph API errors.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select aria-label="Filter logs by platform" value={logPlatform} onChange={(e) => { setLogPlatform(e.target.value); setLogPage(1); }} className="control">
              <option value="">All platforms</option>
              <option value="facebook">Facebook</option>
              <option value="instagram">Instagram</option>
              <option value="other">Other</option>
            </select>
            <select aria-label="Filter logs by status" value={logStatus} onChange={(e) => { setLogStatus(e.target.value); setLogPage(1); }} className="control">
              <option value="">All statuses</option>
              <option value="processed">Processed</option>
              <option value="duplicate">Duplicate</option>
              <option value="ignored">Ignored</option>
              <option value="failed">Failed</option>
            </select>
          </div>
        </div>

        {logsQuery.isLoading ? (
          <Spinner label="Loading integration logs…" />
        ) : !logsQuery.data || logsQuery.data.items.length === 0 ? (
          <div className="p-6"><EmptyState title="No webhook events recorded yet" hint="Test your connection, run a manual sync, or receive a Meta leadgen webhook." /></div>
        ) : (
          <>
            <div className="table-scroll">
              <table className="data-table table-stack">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Type</th>
                    <th>Platform</th>
                    <th>External IDs</th>
                    <th>Linked Lead</th>
                    <th>Status</th>
                    <th>Error / Note</th>
                  </tr>
                </thead>
                <tbody>
                  {logsQuery.data.items.map((log) => (
                    <tr key={log.id}>
                      <td data-label="Time" className="text-xs text-slate-600">{formatDateTime(log.createdAt)}</td>
                      <td data-label="Type" className="capitalize text-xs font-medium">{log.eventType}</td>
                      <td data-label="Platform" className="capitalize text-xs">{log.platform}</td>
                      <td data-label="External IDs">
                        <div className="cell-code">{log.externalLeadId ?? '—'}</div>
                        <div className="cell-meta">{log.formId ? `Form: ${log.formId}` : log.campaignId ? `Camp: ${log.campaignId}` : ''}</div>
                      </td>
                      <td data-label="Linked Lead">
                        {log.lead ? (
                          <div>
                            <div className="cell-primary">{log.lead.customerName}</div>
                            <div className="cell-code">{log.lead.leadCode}</div>
                          </div>
                        ) : '—'}
                      </td>
                      <td data-label="Status">
                        <span className={`badge capitalize ${LOG_PILL[log.status] ?? 'bg-slate-50 text-slate-700 border-slate-200'}`}>
                          {log.status}
                        </span>
                      </td>
                      <td data-label="Error / Note" className="max-w-xs truncate text-xs text-rose-700">{log.errorMessage ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-slate-100 px-4 py-3">
              <Pagination meta={logsQuery.data.meta} onPage={setLogPage} busy={logsQuery.isFetching} />
            </div>
          </>
        )}
      </section>
    </div>
  );
};
