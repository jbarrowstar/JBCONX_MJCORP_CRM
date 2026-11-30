import React, { useState } from 'react';
import { SOCIAL_PLATFORM_LABELS, SOCIAL_PLATFORMS, type CampaignDto, type CampaignStatusValue, type SocialPlatformValue } from '@shared/api/crm';
import { errorMessage } from '@shared/api/errors';
import { Modal } from '../../components/common/Modal';
import { InlineError } from '../../components/common/States';
import { useAppDispatch } from '../../redux/hooks';
import { pushToast } from '../../redux/slices/toastSlice';
import { useCreateCampaignMutation, useUpdateCampaignMutation } from '../../redux/services/crmApi';
import { useListStaffQuery } from '../../redux/services/staffApi';
import { useListTeamsQuery } from '../../redux/services/teamApi';

interface CampaignFormModalProps {
  campaign?: CampaignDto | null;
  onClose: () => void;
}

const toDateInput = (iso?: string | null) => (iso ? iso.slice(0, 10) : '');

export const CampaignFormModal: React.FC<CampaignFormModalProps> = ({ campaign, onClose }) => {
  const dispatch = useAppDispatch();
  const editing = !!campaign;

  const [name, setName] = useState(campaign?.name ?? '');
  const [platform, setPlatform] = useState<SocialPlatformValue>(campaign?.platform ?? 'facebook');
  const [status, setStatus] = useState<CampaignStatusValue>(campaign?.status ?? 'active');
  const [externalCampaignId, setExternalCampaignId] = useState(campaign?.externalCampaignId ?? '');
  const [budget, setBudget] = useState(campaign?.budget != null ? String(campaign.budget) : '');
  const [startDate, setStartDate] = useState(toDateInput(campaign?.startDate));
  const [endDate, setEndDate] = useState(toDateInput(campaign?.endDate));
  const [defaultTeamId, setDefaultTeamId] = useState(campaign?.defaultTeamId ?? '');
  const [defaultAgentId, setDefaultAgentId] = useState(campaign?.defaultAgentId ?? '');
  const [description, setDescription] = useState(campaign?.description ?? '');
  const [isActive, setIsActive] = useState(campaign?.isActive ?? true);
  const [error, setError] = useState<string | null>(null);

  const { data: teams } = useListTeamsQuery({ isActive: true, limit: 100 });
  const { data: pilots } = useListStaffQuery({ role: 'field_agent', isActive: true, limit: 100, ...(defaultTeamId ? { teamId: defaultTeamId } : {}) });

  const [createCampaign, createState] = useCreateCampaignMutation();
  const [updateCampaign, updateState] = useUpdateCampaignMutation();
  const busy = createState.isLoading || updateState.isLoading;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Campaign name must be at least 2 characters.');
      return;
    }
    const parsedBudget = budget.trim() ? Number(budget) : undefined;
    if (parsedBudget !== undefined && (!Number.isFinite(parsedBudget) || parsedBudget < 0)) {
      setError('Enter a valid non-negative budget.');
      return;
    }

    try {
      if (editing && campaign) {
        await updateCampaign({
          id: campaign.id,
          changes: {
            name: name.trim(),
            platform,
            status,
            externalCampaignId: externalCampaignId.trim() || null,
            budget: parsedBudget ?? null,
            startDate: startDate ? new Date(`${startDate}T00:00:00.000Z`).toISOString() : null,
            endDate: endDate ? new Date(`${endDate}T23:59:59.000Z`).toISOString() : null,
            defaultTeamId: defaultTeamId || null,
            defaultAgentId: defaultAgentId || null,
            description: description.trim() || null,
            isActive,
          },
        }).unwrap();
        dispatch(pushToast('success', 'Campaign updated.'));
      } else {
        await createCampaign({
          name: name.trim(),
          platform,
          status,
          ...(externalCampaignId.trim() ? { externalCampaignId: externalCampaignId.trim() } : {}),
          ...(parsedBudget !== undefined ? { budget: parsedBudget } : {}),
          ...(startDate ? { startDate: new Date(`${startDate}T00:00:00.000Z`).toISOString() } : {}),
          ...(endDate ? { endDate: new Date(`${endDate}T23:59:59.000Z`).toISOString() } : {}),
          ...(defaultTeamId ? { defaultTeamId } : {}),
          ...(defaultAgentId ? { defaultAgentId } : {}),
          ...(description.trim() ? { description: description.trim() } : {}),
        }).unwrap();
        dispatch(pushToast('success', 'Campaign created.'));
      }
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <Modal title={editing ? `Edit ${campaign?.campaignCode}` : 'New Marketing Campaign'} onClose={onClose} size="lg" busy={busy}>
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <InlineError message={error} />

        <div>
          <label className="label" htmlFor="cmp-name">Campaign name *</label>
          <input id="cmp-name" className="control w-full" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Q2 Solar Rooftop Meta Lead Gen" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="label" htmlFor="cmp-platform">Platform *</label>
            <select id="cmp-platform" className="control w-full" value={platform} onChange={(e) => setPlatform(e.target.value as SocialPlatformValue)}>
              {SOCIAL_PLATFORMS.map((p) => (
                <option key={p} value={p}>{SOCIAL_PLATFORM_LABELS[p]}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="cmp-status">Status</label>
            <select id="cmp-status" className="control w-full" value={status} onChange={(e) => setStatus(e.target.value as CampaignStatusValue)}>
              <option value="active">Active</option>
              <option value="draft">Draft</option>
              <option value="paused">Paused</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="cmp-budget">Budget</label>
            <input id="cmp-budget" type="number" min="0" step="any" className="control w-full" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="Optional" />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="cmp-ext">External Campaign ID</label>
          <input id="cmp-ext" className="control w-full font-mono text-xs" value={externalCampaignId} onChange={(e) => setExternalCampaignId(e.target.value)} placeholder="e.g. Meta Campaign ID 1202145..." />
          <p className="text-[11px] text-slate-500 mt-1">Used to automatically link inbound Facebook & Instagram Lead Ads to this campaign.</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="cmp-start">Start date</label>
            <input id="cmp-start" type="date" className="control w-full" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="cmp-end">End date</label>
            <input id="cmp-end" type="date" className="control w-full" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="cmp-team">Default team</label>
            <select id="cmp-team" className="control w-full" value={defaultTeamId} onChange={(e) => { setDefaultTeamId(e.target.value); setDefaultAgentId(''); }}>
              <option value="">None</option>
              {teams?.items.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="cmp-pilot">Default Pilot</label>
            <select id="cmp-pilot" className="control w-full" value={defaultAgentId} onChange={(e) => setDefaultAgentId(e.target.value)}>
              <option value="">Unassigned</option>
              {pilots?.items.map((a) => <option key={a.id} value={a.id}>{a.name}{a.team ? ` — ${a.team.name}` : ''}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="label" htmlFor="cmp-desc">Description</label>
          <textarea id="cmp-desc" rows={2} className="control w-full" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Target audience, offer, and creative notes..." />
        </div>

        {editing && (
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input type="checkbox" className="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            Campaign is active
          </label>
        )}

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <button type="button" onClick={onClose} disabled={busy} className="btn btn-ghost">Cancel</button>
          <button type="submit" disabled={busy} className="btn btn-primary">{busy ? 'Saving…' : editing ? 'Save changes' : 'Create campaign'}</button>
        </div>
      </form>
    </Modal>
  );
};
