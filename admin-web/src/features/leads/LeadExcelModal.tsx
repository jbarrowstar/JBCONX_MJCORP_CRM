import React, { useState } from 'react';
import { Download, FileSpreadsheet, Upload, CheckCircle2, AlertTriangle } from 'lucide-react';
import {
  LEAD_STATUS_LABELS, LEAD_STATUSES, SOCIAL_PLATFORM_LABELS, SOCIAL_PLATFORMS,
  type LeadStatusValue, type SocialPlatformValue,
} from '@shared/api/crm';
import { errorMessage } from '@shared/api/errors';
import { webTokenStorage } from '@shared/auth/tokenStorage';
import { Modal } from '../../components/common/Modal';
import { InlineError } from '../../components/common/States';
import { useAppDispatch } from '../../redux/hooks';
import { pushToast } from '../../redux/slices/toastSlice';
import { API_BASE_URL } from '../../redux/services/baseApi';
import {
  type ExcelImportSummary,
  type LeadQuery,
  useGetPublicSettingsQuery,
  useImportLeadsExcelMutation,
  useListCampaignsQuery,
} from '../../redux/services/crmApi';
import { useListStaffQuery } from '../../redux/services/staffApi';
import { useListTeamsQuery } from '../../redux/services/teamApi';

interface LeadExcelModalProps {
  initialFilters?: LeadQuery;
  initialTab?: 'export' | 'import';
  onClose: () => void;
}

export const downloadLeadsExcel = async (filters: LeadQuery, token: string | null): Promise<void> => {
  const qs = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  });
  const url = `${API_BASE_URL.replace(/\/$/, '')}/leads/export/excel${qs.toString() ? `?${qs.toString()}` : ''}`;
  const res = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    let msg = `Export failed (${res.status})`;
    try {
      const json = await res.json();
      if (json?.message) msg = String(json.message);
    } catch { /* non-JSON error */ }
    throw new Error(msg);
  }
  const blob = await res.blob();
  const objUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objUrl;
  a.download = `jbconx-leads-${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(objUrl);
};

export const LeadExcelModal: React.FC<LeadExcelModalProps> = ({ initialFilters = {}, initialTab = 'export', onClose }) => {
  const dispatch = useAppDispatch();
  const [tab, setTab] = useState<'export' | 'import'>(initialTab);

  // Export filter state pre-filled from caller page filters
  const [createdFrom, setCreatedFrom] = useState(initialFilters.createdFrom ? initialFilters.createdFrom.slice(0, 10) : '');
  const [createdTo, setCreatedTo] = useState(initialFilters.createdTo ? initialFilters.createdTo.slice(0, 10) : '');
  const [campaignId, setCampaignId] = useState(initialFilters.campaignId ?? '');
  const [leadSource, setLeadSource] = useState(initialFilters.leadSource ?? '');
  const [socialPlatform, setSocialPlatform] = useState<SocialPlatformValue | ''>(initialFilters.socialPlatform ?? '');
  const [teamId, setTeamId] = useState(initialFilters.teamId ?? '');
  const [assignedAgentId, setAssignedAgentId] = useState(initialFilters.assignedAgentId ?? '');
  const [status, setStatus] = useState<LeadStatusValue | ''>((initialFilters.status as LeadStatusValue | undefined) ?? '');
  const [exporting, setExporting] = useState(false);
  const [exportErr, setExportErr] = useState<string | null>(null);

  // Import state
  const [file, setFile] = useState<File | null>(null);
  const [importErr, setImportErr] = useState<string | null>(null);
  const [summary, setSummary] = useState<ExcelImportSummary | null>(null);
  const [importExcel, importState] = useImportLeadsExcelMutation();

  const { data: settings } = useGetPublicSettingsQuery();
  const { data: campaigns } = useListCampaignsQuery({ limit: 100 });
  const { data: teams } = useListTeamsQuery({ limit: 100 });
  const { data: pilots } = useListStaffQuery({ role: 'field_agent', limit: 100 });
  const sources = settings?.operational.leadSources ?? ['Facebook', 'Instagram', 'Google Ads', 'Website', 'WhatsApp', 'Referral', 'Direct Enquiry', 'Other'];

  const handleExport = async () => {
    setExportErr(null);
    setExporting(true);
    try {
      const token = await webTokenStorage.get();
      await downloadLeadsExcel(
        {
          ...initialFilters,
          createdFrom: createdFrom ? new Date(`${createdFrom}T00:00:00.000Z`).toISOString() : undefined,
          createdTo: createdTo ? new Date(`${createdTo}T23:59:59.999Z`).toISOString() : undefined,
          campaignId: campaignId || undefined,
          leadSource: leadSource || undefined,
          socialPlatform: socialPlatform || undefined,
          teamId: teamId || undefined,
          assignedAgentId: assignedAgentId || undefined,
          status: status || undefined,
        },
        token,
      );
      dispatch(pushToast('success', 'Excel workbook (.xlsx) exported with all matching records.'));
    } catch (err) {
      setExportErr((err as Error).message || 'Could not export Excel workbook.');
    } finally {
      setExporting(false);
    }
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setImportErr(null);
    if (!file) {
      setImportErr('Select an .xlsx file to upload.');
      return;
    }
    try {
      const res = await importExcel(file).unwrap();
      setSummary(res);
      dispatch(pushToast('success', `Imported ${res.importedCount} of ${res.totalRows} lead(s).`));
    } catch (err) {
      setImportErr(errorMessage(err));
    }
  };

  return (
    <Modal title="Customer Leads — Excel (.xlsx)" onClose={onClose} size="lg" busy={exporting || importState.isLoading}>
      <div className="p-5 space-y-4">
        <div className="segmented">
          <button type="button" aria-selected={tab === 'export'} onClick={() => setTab('export')}>
            <span className="inline-flex items-center gap-1.5"><Download className="w-3.5 h-3.5" /> Export to Excel</span>
          </button>
          <button type="button" aria-selected={tab === 'import'} onClick={() => setTab('import')}>
            <span className="inline-flex items-center gap-1.5"><Upload className="w-3.5 h-3.5" /> Import Excel</span>
          </button>
        </div>

        {tab === 'export' ? (
          <div className="space-y-4">
            <InlineError message={exportErr} />
            <p className="text-xs text-slate-600">
              Exports all records matching these filters across all pages into an <code className="font-mono">.xlsx</code> workbook with Lead ID, customer contact, platform, campaign, Pilot, team, follow-up date, and conversion status. Spreadsheet formula prefixes are neutralized automatically.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="xl-from">Registration from</label>
                <input id="xl-from" type="date" className="control w-full" value={createdFrom} onChange={(e) => setCreatedFrom(e.target.value)} />
              </div>
              <div>
                <label className="label" htmlFor="xl-to">Registration to</label>
                <input id="xl-to" type="date" className="control w-full" value={createdTo} onChange={(e) => setCreatedTo(e.target.value)} />
              </div>
              <div>
                <label className="label" htmlFor="xl-platform">Social platform</label>
                <select id="xl-platform" className="control w-full" value={socialPlatform} onChange={(e) => setSocialPlatform(e.target.value as SocialPlatformValue | '')}>
                  <option value="">All platforms</option>
                  {SOCIAL_PLATFORMS.map((p) => <option key={p} value={p}>{SOCIAL_PLATFORM_LABELS[p]}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="xl-campaign">Campaign</label>
                <select id="xl-campaign" className="control w-full" value={campaignId} onChange={(e) => setCampaignId(e.target.value)}>
                  <option value="">All campaigns</option>
                  {campaigns?.items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="xl-source">Lead source</label>
                <select id="xl-source" className="control w-full" value={leadSource} onChange={(e) => setLeadSource(e.target.value)}>
                  <option value="">All sources</option>
                  {sources.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="xl-status">Status</label>
                <select id="xl-status" className="control w-full" value={status} onChange={(e) => setStatus(e.target.value as LeadStatusValue | '')}>
                  <option value="">All statuses</option>
                  {LEAD_STATUSES.map((s) => <option key={s} value={s}>{LEAD_STATUS_LABELS[s]}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="xl-team">Team</label>
                <select id="xl-team" className="control w-full" value={teamId} onChange={(e) => setTeamId(e.target.value)}>
                  <option value="">All teams in scope</option>
                  {teams?.items.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="xl-pilot">Assigned Pilot</label>
                <select id="xl-pilot" className="control w-full" value={assignedAgentId} onChange={(e) => setAssignedAgentId(e.target.value)}>
                  <option value="">All Pilots</option>
                  {pilots?.items.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button type="button" onClick={onClose} className="btn btn-ghost">Close</button>
              <button type="button" onClick={handleExport} disabled={exporting} className="btn btn-primary">
                <FileSpreadsheet className="w-4 h-4" /> {exporting ? 'Preparing workbook…' : 'Download .xlsx'}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleImport} className="space-y-4">
            <InlineError message={importErr} />
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 space-y-1">
              <p className="font-semibold text-slate-800">Supported Excel Columns (.xlsx)</p>
              <p>
                Required: <strong>Customer Name</strong>, <strong>Mobile Number</strong>, <strong>City</strong>, <strong>State</strong>, <strong>Interested Service</strong>, <strong>Lead Source</strong>.
              </p>
              <p>
                Optional: Email, Address, Social Media Platform, Campaign Name, Priority, Team, Assigned Pilot, Remarks. Existing leads matching normalized mobile numbers are skipped and never silently overwritten.
              </p>
            </div>

            <div>
              <label className="label" htmlFor="xl-upload">Select .xlsx workbook</label>
              <input
                id="xl-upload"
                type="file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={(e) => { setFile(e.target.files?.[0] ?? null); setSummary(null); }}
                className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-brand-50 file:text-brand-700 file:font-medium hover:file:bg-brand-100"
              />
            </div>

            {summary && (
              <div className="space-y-3 rounded-xl border border-slate-200 p-4 bg-white">
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="rounded-lg bg-slate-50 p-2">
                    <div className="text-lg font-bold text-slate-900">{summary.totalRows}</div>
                    <div className="text-[11px] text-slate-500">Total rows</div>
                  </div>
                  <div className="rounded-lg bg-emerald-50 p-2">
                    <div className="text-lg font-bold text-emerald-700">{summary.importedCount}</div>
                    <div className="text-[11px] text-emerald-700">Imported</div>
                  </div>
                  <div className="rounded-lg bg-amber-50 p-2">
                    <div className="text-lg font-bold text-amber-800">{summary.duplicateCount}</div>
                    <div className="text-[11px] text-amber-800">Duplicates</div>
                  </div>
                  <div className="rounded-lg bg-rose-50 p-2">
                    <div className="text-lg font-bold text-rose-700">{summary.failedCount - summary.duplicateCount}</div>
                    <div className="text-[11px] text-rose-700">Errors</div>
                  </div>
                </div>

                {summary.imported.length > 0 && (
                  <div className="text-xs text-emerald-800 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                    <span>First imported: {summary.imported.slice(0, 3).map((x) => `${x.leadCode} (${x.customerName})`).join(', ')}{summary.imported.length > 3 ? ` +${summary.imported.length - 3} more` : ''}</span>
                  </div>
                )}

                {summary.errors.length > 0 && (
                  <div className="max-h-44 overflow-y-auto scroll-thin border border-slate-200 rounded-lg divide-y divide-slate-100 text-xs">
                    {summary.errors.map((errItem, idx) => (
                      <div key={idx} className="px-3 py-2 flex items-start gap-2">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 mt-0.5 flex-shrink-0" />
                        <div className="min-w-0">
                          <span className="font-semibold">Row {errItem.row}</span>
                          {errItem.customerName ? ` (${errItem.customerName})` : ''}:{' '}
                          <span className="text-slate-600">{errItem.reason}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button type="button" onClick={onClose} className="btn btn-ghost">Close</button>
              <button type="submit" disabled={importState.isLoading || !file} className="btn btn-primary">
                <Upload className="w-4 h-4" /> {importState.isLoading ? 'Importing…' : 'Upload & Import'}
              </button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
};
