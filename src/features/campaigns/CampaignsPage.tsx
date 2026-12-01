import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KanbanSquare, Megaphone, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  SOCIAL_PLATFORM_LABELS, SOCIAL_PLATFORMS,
  type CampaignDto, type CampaignStatusValue, type SocialPlatformValue,
} from '@shared/api/crm';
import { errorMessage } from '@shared/api/errors';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Pagination } from '../../components/common/Pagination';
import { EmptyState, ErrorState, Spinner } from '../../components/common/States';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import { pushToast } from '../../redux/slices/toastSlice';
import { useDeleteCampaignMutation, useListCampaignsQuery } from '../../redux/services/crmApi';
import { CampaignFormModal } from './CampaignFormModal';

const STATUS_BADGE: Record<CampaignStatusValue, string> = {
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  draft: 'bg-slate-50 text-slate-600 border-slate-200',
  paused: 'bg-amber-50 text-amber-700 border-amber-200',
  completed: 'bg-brand-50 text-brand-700 border-brand-200',
};

export const CampaignsPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((s) => s.auth.user);
  const canManage = user?.role === 'super_admin' || user?.role === 'marketing_manager';

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [platform, setPlatform] = useState<SocialPlatformValue | ''>('');
  const [status, setStatus] = useState<CampaignStatusValue | ''>('');

  const [modalCampaign, setModalCampaign] = useState<CampaignDto | 'new' | null>(null);
  const [deleting, setDeleting] = useState<CampaignDto | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 250);
    return () => clearTimeout(t);
  }, [search]);
  useEffect(() => setPage(1), [debounced, platform, status]);

  const { data, isLoading, isFetching, error, refetch } = useListCampaignsQuery({
    page,
    limit: 15,
    ...(debounced && { search: debounced }),
    ...(platform && { platform }),
    ...(status && { status }),
  });

  const [deleteCampaign, deleteState] = useDeleteCampaignMutation();

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await deleteCampaign(deleting.id).unwrap();
      dispatch(pushToast('success', `Campaign ${deleting.name} deleted.`));
      setDeleting(null);
    } catch (err) {
      dispatch(pushToast('error', errorMessage(err)));
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <p className="page-eyebrow">Marketing</p>
          <h1 className="page-title">Marketing Campaigns</h1>
          <p className="page-subtitle">Manage social and paid ad campaigns with automatic lead attribution and conversion tracking.</p>
        </div>
        {canManage && (
          <div className="page-actions">
            <button type="button" onClick={() => setModalCampaign('new')} className="btn btn-primary">
              <Plus className="w-4 h-4" /> New Campaign
            </button>
          </div>
        )}
      </div>

      <section className="card">
        <div className="toolbar sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-xs">
            <Search className="control-icon" />
            <input
              aria-label="Search campaigns"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search campaign name, code or external ID…"
              className="control w-full pl-9"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <select aria-label="Filter by platform" value={platform} onChange={(e) => setPlatform(e.target.value as SocialPlatformValue | '')} className="control">
              <option value="">All platforms</option>
              {SOCIAL_PLATFORMS.map((p) => <option key={p} value={p}>{SOCIAL_PLATFORM_LABELS[p]}</option>)}
            </select>
            <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value as CampaignStatusValue | '')} className="control">
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="draft">Draft</option>
              <option value="paused">Paused</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>

        {isLoading ? (
          <Spinner label="Loading campaigns…" />
        ) : error ? (
          <div className="p-4"><ErrorState message={errorMessage(error)} onRetry={refetch} /></div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Megaphone}
              title="No campaigns match these filters"
              hint={canManage ? 'Create a campaign to organize leads by Facebook, Instagram, Google Ads, or other sources.' : 'Ask a manager to create marketing campaigns.'}
            />
          </div>
        ) : (
          <>
            <div className="table-scroll">
              <table className="data-table table-stack">
                <thead>
                  <tr>
                    <th>Campaign</th>
                    <th>Platform</th>
                    <th>Status</th>
                    <th className="text-right">Enquiries</th>
                    <th className="text-right">Contacted</th>
                    <th className="text-right">Interested</th>
                    <th className="text-right">Converted</th>
                    <th>Default Routing</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((c) => (
                    <tr key={c.id}>
                      <td data-stack="head">
                        <div className="cell-primary">{c.name}</div>
                        <div className="cell-code">
                          {c.campaignCode}{c.externalCampaignId ? ` · Ext: ${c.externalCampaignId}` : ''}
                        </div>
                      </td>
                      <td data-label="Platform">
                        <span className="badge bg-slate-50 text-slate-700 border-slate-200">
                          {SOCIAL_PLATFORM_LABELS[c.platform] ?? c.platform}
                        </span>
                      </td>
                      <td data-label="Status">
                        <span className={`badge capitalize ${STATUS_BADGE[c.status]}`}>{c.status}</span>
                      </td>
                      <td data-label="Enquiries" className="text-right font-semibold tabular-nums">{c.metrics.totalLeads}</td>
                      <td data-label="Contacted" className="text-right tabular-nums">{c.metrics.contactedLeads}</td>
                      <td data-label="Interested" className="text-right tabular-nums">{c.metrics.interestedLeads}</td>
                      <td data-label="Converted" className="text-right tabular-nums">
                        <span className="font-semibold text-emerald-700">{c.metrics.convertedLeads}</span>{' '}
                        <span className="text-xs text-slate-400">({c.metrics.conversionRate}%)</span>
                      </td>
                      <td data-label="Default Routing">
                        <div className="text-xs text-slate-800">{c.defaultAgent?.name ?? '—'}</div>
                        <div className="cell-meta">{c.defaultTeam?.name ?? 'No default team'}</div>
                      </td>
                      <td data-label="Actions" className="text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/pipeline?campaignId=${c.id}`)}
                            className="row-action text-brand-700 hover:bg-brand-50"
                            title="View in pipeline"
                          >
                            <KanbanSquare className="w-3.5 h-3.5" /> Pipeline
                          </button>
                          {canManage && (
                            <>
                              <button
                                type="button"
                                onClick={() => setModalCampaign(c)}
                                className="row-action text-slate-700 hover:bg-slate-100"
                                aria-label={`Edit ${c.name}`}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              {user?.role === 'super_admin' && (
                                <button
                                  type="button"
                                  onClick={() => setDeleting(c)}
                                  className="row-action text-rose-600 hover:bg-rose-50"
                                  aria-label={`Delete ${c.name}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-slate-100 px-4 py-3">
              <Pagination meta={data.meta} onPage={setPage} busy={isFetching} />
            </div>
          </>
        )}
      </section>

      {modalCampaign && (
        <CampaignFormModal
          campaign={modalCampaign === 'new' ? null : modalCampaign}
          onClose={() => setModalCampaign(null)}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete campaign?"
          message={<>Are you sure you want to delete <strong>{deleting.name}</strong>? Existing leads linked to this campaign will keep their historical source details.</>}
          confirmLabel="Delete campaign"
          danger
          busy={deleteState.isLoading}
          onConfirm={handleDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
};
