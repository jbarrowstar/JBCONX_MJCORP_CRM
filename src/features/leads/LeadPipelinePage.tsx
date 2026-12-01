import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, CalendarClock, FileSpreadsheet, Plus, Search, Table } from 'lucide-react';
import {
  formatDateTime,
  LEAD_STATUS_LABELS,
  LEAD_STATUSES,
  PIPELINE_STAGE_LABELS,
  PIPELINE_STAGE_STYLES,
  PIPELINE_STAGES,
  SOCIAL_PLATFORM_LABELS,
  SOCIAL_PLATFORMS,
  type LeadDto,
  type LeadStatusValue,
  type PipelineStageValue,
  type SocialPlatformValue,
} from '@shared/api/crm';
import { PriorityBadge } from '@shared/components/LeadBadges';
import { errorMessage } from '@shared/api/errors';
import { Modal } from '../../components/common/Modal';
import { ErrorState, InlineError, Spinner } from '../../components/common/States';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import { pushToast } from '../../redux/slices/toastSlice';
import {
  type LeadQuery,
  useGetPipelineBoardQuery,
  useGetPublicSettingsQuery,
  useListCampaignsQuery,
  useMovePipelineStageMutation,
} from '../../redux/services/crmApi';
import { useListStaffQuery } from '../../redux/services/staffApi';
import { useListTeamsQuery } from '../../redux/services/teamApi';
import { LeadDetailDrawer } from './LeadDetailDrawer';
import { LeadExcelModal } from './LeadExcelModal';
import { LeadFormModal } from './LeadFormModal';

interface MoveStageModalProps {
  lead: LeadDto;
  initialStage: PipelineStageValue;
  onClose: () => void;
}

const MoveStageModal: React.FC<MoveStageModalProps> = ({ lead, initialStage, onClose }) => {
  const dispatch = useAppDispatch();
  const [stage, setStage] = useState<PipelineStageValue>(initialStage);
  const [assignedAgentId, setAssignedAgentId] = useState(lead.assignedAgentId ?? '');
  const [teamId, setTeamId] = useState(lead.teamId ?? '');
  const [nextFollowUpAt, setNextFollowUpAt] = useState('');
  const [lostReason, setLostReason] = useState('');
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState<string | null>(null);

  const { data: teams } = useListTeamsQuery({ isActive: true, limit: 100 });
  const { data: pilots } = useListStaffQuery({ role: 'field_agent', isActive: true, limit: 100 });
  const [moveStage, { isLoading }] = useMovePipelineStageMutation();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (stage === 'lost' && lostReason.trim().length < 3) {
      setError('Enter the reason this lead was lost (min 3 characters).');
      return;
    }
    try {
      await moveStage({
        id: lead.id,
        stage,
        ...(remarks.trim() ? { remarks: remarks.trim() } : {}),
        ...(stage === 'lost' ? { lostReason: lostReason.trim() } : {}),
        ...(nextFollowUpAt ? { nextFollowUpAt: new Date(nextFollowUpAt).toISOString() } : {}),
        ...(assignedAgentId ? { assignedAgentId } : {}),
        ...(teamId ? { teamId } : {}),
      }).unwrap();
      dispatch(pushToast('success', `${lead.customerName} moved to ${PIPELINE_STAGE_LABELS[stage]}.`));
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <Modal title={`Move Pipeline Stage — ${lead.leadCode}`} onClose={onClose} size="md" busy={isLoading}>
      <form onSubmit={submit} className="p-5 space-y-4">
        <InlineError message={error} />
        <div>
          <label className="label" htmlFor="mv-stage">Target Pipeline Stage</label>
          <select id="mv-stage" className="control w-full" value={stage} onChange={(e) => setStage(e.target.value as PipelineStageValue)}>
            {PIPELINE_STAGES.map((s) => <option key={s} value={s}>{PIPELINE_STAGE_LABELS[s]}</option>)}
          </select>
        </div>

        {(stage === 'assigned' || !lead.assignedAgentId) && stage !== 'new_lead' && stage !== 'unassigned' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="mv-team">Team</label>
              <select id="mv-team" className="control w-full" value={teamId} onChange={(e) => setTeamId(e.target.value)}>
                <option value="">Keep current</option>
                {teams?.items.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="mv-pilot">Assign Pilot</label>
              <select id="mv-pilot" className="control w-full" value={assignedAgentId} onChange={(e) => setAssignedAgentId(e.target.value)}>
                <option value="">Unassigned</option>
                {pilots?.items.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
          </div>
        )}

        {(stage === 'follow_up' || stage === 'meeting_scheduled' || stage === 'site_visit') && (
          <div>
            <label className="label" htmlFor="mv-fu">Schedule Follow-up Date (optional)</label>
            <input id="mv-fu" type="datetime-local" className="control w-full" value={nextFollowUpAt} onChange={(e) => setNextFollowUpAt(e.target.value)} />
          </div>
        )}

        {stage === 'lost' && (
          <div>
            <label className="label" htmlFor="mv-lost">Lost reason *</label>
            <textarea id="mv-lost" rows={2} className="control w-full" value={lostReason} onChange={(e) => setLostReason(e.target.value)} placeholder="Price, chose competitor, not reachable…" />
          </div>
        )}

        <div>
          <label className="label" htmlFor="mv-remarks">Remarks / Activity note</label>
          <input id="mv-remarks" className="control w-full" value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Optional note logged in lead timeline" />
        </div>

        <div className="modal-actions">
          <button type="button" onClick={onClose} disabled={isLoading} className="btn btn-ghost">Cancel</button>
          <button type="submit" disabled={isLoading} className="btn btn-primary">{isLoading ? 'Moving…' : 'Update Stage'}</button>
        </div>
      </form>
    </Modal>
  );
};

export const LeadPipelinePage: React.FC = () => {
  const dispatch = useAppDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useAppSelector((s) => s.auth.user);
  const isLeader = user?.role === 'team_leader';

  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [socialPlatform, setSocialPlatform] = useState<SocialPlatformValue | ''>('');
  const [campaignId, setCampaignId] = useState(searchParams.get('campaignId') ?? '');
  const [leadSource, setLeadSource] = useState('');
  const [teamId, setTeamId] = useState('');
  const [assignedAgentId, setAssignedAgentId] = useState('');
  const [status, setStatus] = useState<LeadStatusValue | ''>('');
  const [createdFrom, setCreatedFrom] = useState('');
  const [createdTo, setCreatedTo] = useState('');

  const [dragLeadId, setDragLeadId] = useState<string | null>(null);
  const [moving, setMoving] = useState<{ lead: LeadDto; stage: PipelineStageValue } | null>(null);
  const [creating, setCreating] = useState(false);
  const [excelOpen, setExcelOpen] = useState(false);

  const openId = searchParams.get('open');
  const openLead = (id: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (id) next.set('open', id);
    else next.delete('open');
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 250);
    return () => clearTimeout(t);
  }, [search]);

  const filters: LeadQuery = {
    ...(debounced && { search: debounced }),
    ...(socialPlatform && { socialPlatform }),
    ...(campaignId && { campaignId }),
    ...(leadSource && { leadSource }),
    ...(teamId && { teamId }),
    ...(assignedAgentId && { assignedAgentId }),
    ...(status && { status }),
    ...(createdFrom && { createdFrom: new Date(`${createdFrom}T00:00:00.000Z`).toISOString() }),
    ...(createdTo && { createdTo: new Date(`${createdTo}T23:59:59.999Z`).toISOString() }),
  };

  const { data, isLoading, error, refetch } = useGetPipelineBoardQuery({ ...filters, limit: 50 });
  const { data: settings } = useGetPublicSettingsQuery();
  const { data: campaigns } = useListCampaignsQuery({ limit: 100 });
  const { data: teams } = useListTeamsQuery({ limit: 100 });
  const { data: pilots } = useListStaffQuery({ role: 'field_agent', limit: 100, ...(teamId && { teamId }) });
  const [moveStage] = useMovePipelineStageMutation();

  const sources = settings?.operational.leadSources ?? [];

  const handleDropOnStage = async (targetStage: PipelineStageValue) => {
    if (!dragLeadId || !data) return;
    const dragged = Object.values(data.stages).flatMap((col) => col.items).find((l) => l.id === dragLeadId);
    setDragLeadId(null);
    if (!dragged || dragged.pipelineStage === targetStage) return;

    // Require modal for lost reason or unassigned -> assigned
    if (targetStage === 'lost' || (targetStage === 'assigned' && !dragged.assignedAgentId)) {
      setMoving({ lead: dragged, stage: targetStage });
      return;
    }

    try {
      await moveStage({ id: dragged.id, stage: targetStage }).unwrap();
      dispatch(pushToast('success', `${dragged.customerName} moved to ${PIPELINE_STAGE_LABELS[targetStage]}.`));
    } catch (err) {
      dispatch(pushToast('error', errorMessage(err)));
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <p className="page-eyebrow">Sales Pipeline</p>
          <h1 className="page-title">Lead Pipeline Board</h1>
          <p className="page-subtitle">
            {data ? `${data.total.toLocaleString()} leads across 11 stages` : 'Visual Kanban board synced with CRM lead lifecycle.'}
          </p>
        </div>
        <div className="page-actions">
          <Link to="/admin/leads" className="btn btn-secondary"><Table className="w-4 h-4" /> Table View</Link>
          <button type="button" onClick={() => setExcelOpen(true)} className="btn btn-secondary"><FileSpreadsheet className="w-4 h-4" /> Excel</button>
          <button type="button" onClick={() => setCreating(true)} className="btn btn-primary"><Plus className="w-4 h-4" /> New Lead</button>
        </div>
      </div>

      {/* Filters */}
      <section className="card p-3 sm:p-4 space-y-3">
        <div className="flex flex-wrap gap-2 filter-grid">
          <div className="filter-full relative flex-1 min-w-[200px]">
            <Search className="control-icon" />
            <input aria-label="Search pipeline" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search customer, mobile, city, code…" className="control w-full pl-9" />
          </div>
          <select aria-label="Social platform" value={socialPlatform} onChange={(e) => setSocialPlatform(e.target.value as SocialPlatformValue | '')} className="control">
            <option value="">All platforms</option>
            {SOCIAL_PLATFORMS.map((p) => <option key={p} value={p}>{SOCIAL_PLATFORM_LABELS[p]}</option>)}
          </select>
          <select aria-label="Campaign" value={campaignId} onChange={(e) => setCampaignId(e.target.value)} className="control">
            <option value="">All campaigns</option>
            {campaigns?.items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select aria-label="Lead source" value={leadSource} onChange={(e) => setLeadSource(e.target.value)} className="control">
            <option value="">All sources</option>
            {sources.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 filter-grid">
          {!isLeader && (
            <select aria-label="Team" value={teamId} onChange={(e) => { setTeamId(e.target.value); setAssignedAgentId(''); }} className="control">
              <option value="">All teams</option>
              {teams?.items.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          )}
          <select aria-label="Assigned Pilot" value={assignedAgentId} onChange={(e) => setAssignedAgentId(e.target.value)} className="control">
            <option value="">All Pilots</option>
            {pilots?.items.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <select aria-label="Lead status" value={status} onChange={(e) => setStatus(e.target.value as LeadStatusValue | '')} className="control">
            <option value="">All statuses</option>
            {LEAD_STATUSES.map((s) => <option key={s} value={s}>{LEAD_STATUS_LABELS[s]}</option>)}
          </select>
          <div className="filter-full flex items-center gap-1.5 text-xs text-slate-500 w-full sm:w-auto">
            <span>From</span>
            <input aria-label="Created from" type="date" value={createdFrom} onChange={(e) => setCreatedFrom(e.target.value)} className="control min-w-0 flex-1 sm:flex-none" />
            <span>to</span>
            <input aria-label="Created to" type="date" value={createdTo} onChange={(e) => setCreatedTo(e.target.value)} className="control min-w-0 flex-1 sm:flex-none" />
          </div>
        </div>
      </section>

      {isLoading ? (
        <Spinner label="Loading pipeline board…" />
      ) : error || !data ? (
        <ErrorState message={errorMessage(error)} onRetry={refetch} />
      ) : (
        <div className="overflow-x-auto scroll-thin pb-3 snap-x snap-mandatory md:snap-none -mx-4 px-4 sm:mx-0 sm:px-0">
          <div className="flex gap-3 min-w-max items-start">
            {PIPELINE_STAGES.map((stage) => {
              const col = data.stages[stage] ?? { count: 0, items: [] };
              return (
                <section
                  key={stage}
                  aria-label={`${PIPELINE_STAGE_LABELS[stage]} stage`}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropOnStage(stage)}
                  className="w-[85vw] max-w-[18rem] sm:w-72 snap-start flex-shrink-0 rounded-xl bg-slate-100/80 border border-slate-200/80 flex flex-col max-h-[72vh]"
                >
                  <header className="px-3.5 py-3 border-b border-slate-200/70 flex items-center justify-between gap-2 bg-white/80 rounded-t-xl">
                    <span className={`badge ${PIPELINE_STAGE_STYLES[stage]}`}>{PIPELINE_STAGE_LABELS[stage]}</span>
                    <span className="text-xs font-bold text-slate-700 tabular-nums">{col.count}</span>
                  </header>

                  <div className="p-2.5 space-y-2.5 overflow-y-auto scroll-thin flex-1">
                    {col.items.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-slate-300/80 py-6 px-3 text-center text-xs text-slate-400">
                        Drop lead here
                      </div>
                    ) : (
                      col.items.map((l) => (
                        <article
                          key={l.id}
                          draggable
                          onDragStart={() => setDragLeadId(l.id)}
                          className="rounded-lg bg-white border border-slate-200 p-3 shadow-xs hover:border-brand-300 transition-colors space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button type="button" onClick={() => openLead(l.id)} className="text-left min-w-0">
                              <div className="text-[13px] font-semibold text-slate-900 truncate hover:text-brand-700">{l.customerName}</div>
                              <div className="cell-code">{l.leadCode} · {l.city}</div>
                            </button>
                            <PriorityBadge priority={l.priority} />
                          </div>

                          <p className="text-xs text-slate-600 truncate">{l.interestedService}</p>

                          <div className="flex flex-wrap gap-1">
                            <span className="badge bg-slate-50 text-slate-600 border-slate-200">{l.leadSource}</span>
                            {l.socialPlatform && (
                              <span className="badge bg-sky-50 text-sky-700 border-sky-200">
                                {SOCIAL_PLATFORM_LABELS[l.socialPlatform]}
                              </span>
                            )}
                            {l.campaignName && (
                              <span className="badge bg-violet-50 text-violet-700 border-violet-200 truncate max-w-[160px]" title={l.campaignName}>
                                {l.campaignName}
                              </span>
                            )}
                          </div>

                          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                            <span className="truncate">{l.assignedAgent?.name ?? 'Unassigned'}</span>
                            <button
                              type="button"
                              onClick={() => setMoving({ lead: l, stage: l.pipelineStage })}
                              className="inline-flex items-center gap-1 text-brand-700 font-medium hover:underline flex-shrink-0"
                            >
                              Move <ArrowRight className="w-3 h-3" />
                            </button>
                          </div>

                          {l.nextFollowUpAt && (
                            <div className={`flex items-center gap-1 text-[11px] ${l.isFollowUpOverdue ? 'text-rose-600 font-medium' : 'text-slate-500'}`}>
                              <CalendarClock className="w-3 h-3 flex-shrink-0" />
                              <span>Follow-up: {formatDateTime(l.nextFollowUpAt)}</span>
                            </div>
                          )}
                        </article>
                      ))
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}

      {moving && <MoveStageModal lead={moving.lead} initialStage={moving.stage} onClose={() => setMoving(null)} />}
      {creating && <LeadFormModal onClose={() => setCreating(false)} onSaved={(l) => openLead(l.id)} />}
      {excelOpen && <LeadExcelModal initialFilters={filters} onClose={() => setExcelOpen(false)} />}
      {openId && <LeadDetailDrawer leadId={openId} onClose={() => openLead(null)} />}
    </div>
  );
};
