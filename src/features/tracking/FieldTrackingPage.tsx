import React, { useMemo, useState } from 'react';
import {
  Activity, AlertTriangle, Clock, MapPin, Plus, Power, Radio, Navigation, Users,
} from 'lucide-react';
import { formatDateTime } from '@shared/api/crm';
import { formatCoords, mapsUrl, type TrackingSessionStatusValue } from '@shared/api/fieldwork';
import { errorMessage } from '@shared/api/errors';
import { LeafletMap, type MapMarkerItem } from '@shared/components/LeafletMap';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Modal } from '../../components/common/Modal';
import { Pagination } from '../../components/common/Pagination';
import { EmptyState, ErrorState, InlineError, Spinner } from '../../components/common/States';
import { useAppDispatch } from '../../redux/hooks';
import { pushToast } from '../../redux/slices/toastSlice';
import {
  useEndTrackingSessionMutation,
  useGetLiveTrackingQuery,
  useGetTrackingTrailQuery,
  useListTrackingSessionsQuery,
  useRequestTrackingSessionMutation,
} from '../../redux/services/fieldApi';
import { useListStaffQuery } from '../../redux/services/staffApi';
import { useListTeamsQuery } from '../../redux/services/teamApi';

const SESSION_BADGE: Record<TrackingSessionStatusValue, string> = {
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  declined: 'bg-rose-50 text-rose-700 border-rose-200',
  ended: 'bg-slate-100 text-slate-600 border-slate-200',
};

const RequestTrackingModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const dispatch = useAppDispatch();
  const [teamId, setTeamId] = useState('');
  const [agentId, setAgentId] = useState('');
  const [reason, setReason] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(120);
  const [intervalSeconds, setIntervalSeconds] = useState(30);
  const [error, setError] = useState<string | null>(null);

  const { data: teams } = useListTeamsQuery({ isActive: true, limit: 100 });
  const { data: pilots } = useListStaffQuery({ role: 'field_agent', isActive: true, limit: 100, ...(teamId && { teamId }) });
  const [requestTracking, { isLoading }] = useRequestTrackingSessionMutation();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!agentId) {
      setError('Select a Pilot to request tracking.');
      return;
    }
    if (reason.trim().length < 5) {
      setError('Provide a clear business reason (at least 5 characters) shown to the Pilot.');
      return;
    }
    try {
      await requestTracking({
        agentId,
        reason: reason.trim(),
        durationMinutes,
        intervalSeconds,
      }).unwrap();
      dispatch(pushToast('success', 'Consent-based tracking request sent to Pilot.'));
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <Modal title="Request Pilot Tracking Session" onClose={onClose} size="md" busy={isLoading}>
      <form onSubmit={submit} className="p-5 space-y-4">
        <InlineError message={error} />
        <p className="text-xs text-slate-600 bg-brand-50/60 border border-brand-100 rounded-lg p-3">
          Location sharing starts only after the Pilot reviews the reason and explicitly clicks <strong>Accept</strong> in their Pilot workspace.
        </p>

        <div>
          <label className="label" htmlFor="tr-team">Filter by Team</label>
          <select id="tr-team" className="control w-full" value={teamId} onChange={(e) => { setTeamId(e.target.value); setAgentId(''); }}>
            <option value="">All teams</option>
            {teams?.items.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>

        <div>
          <label className="label" htmlFor="tr-pilot">Pilot *</label>
          <select id="tr-pilot" className="control w-full" value={agentId} onChange={(e) => setAgentId(e.target.value)}>
            <option value="">Select Pilot…</option>
            {pilots?.items.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.employeeCode ?? '—'}){p.team ? ` · ${p.team.name}` : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="label" htmlFor="tr-reason">Reason shown to Pilot *</label>
          <textarea
            id="tr-reason"
            rows={2}
            className="control w-full"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Site visit coordination in Bengaluru North sector"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="tr-dur">Duration (minutes)</label>
            <input id="tr-dur" type="number" min={5} max={1440} className="control w-full" value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} />
          </div>
          <div>
            <label className="label" htmlFor="tr-int">Ping interval (seconds)</label>
            <input id="tr-int" type="number" min={5} max={3600} className="control w-full" value={intervalSeconds} onChange={(e) => setIntervalSeconds(Number(e.target.value))} />
          </div>
        </div>

        <div className="modal-actions">
          <button type="button" onClick={onClose} disabled={isLoading} className="btn btn-ghost">Cancel</button>
          <button type="submit" disabled={isLoading} className="btn btn-primary">{isLoading ? 'Sending…' : 'Send Tracking Request'}</button>
        </div>
      </form>
    </Modal>
  );
};

export const FieldTrackingPage: React.FC = () => {
  const dispatch = useAppDispatch();

  const [teamId, setTeamId] = useState('');
  const [agentId, setAgentId] = useState('');
  const [status, setStatus] = useState<TrackingSessionStatusValue | ''>('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);

  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [requestOpen, setRequestOpen] = useState(false);
  const [endingSessionId, setEndingSessionId] = useState<string | null>(null);

  const { data: teams } = useListTeamsQuery({ limit: 100 });
  const { data: pilots } = useListStaffQuery({ role: 'field_agent', limit: 100, ...(teamId && { teamId }) });

  const liveQuery = useGetLiveTrackingQuery(undefined, { pollingInterval: 15000 });
  const sessionsQuery = useListTrackingSessionsQuery({
    page,
    limit: 12,
    ...(teamId && { teamId }),
    ...(agentId && { agentId }),
    ...(status && { status }),
    ...(fromDate && { from: new Date(`${fromDate}T00:00:00.000Z`).toISOString() }),
    ...(toDate && { to: new Date(`${toDate}T23:59:59.999Z`).toISOString() }),
  });

  const trailQuery = useGetTrackingTrailQuery(
    { sessionId: selectedSessionId ?? '', limit: 500 },
    { skip: !selectedSessionId },
  );

  const [endTracking, endState] = useEndTrackingSessionMutation();

  const filteredLive = useMemo(() => {
    const items = liveQuery.data ?? [];
    return items.filter((item) => {
      if (teamId && item.session.teamId !== teamId) return false;
      if (agentId && item.session.agentId !== agentId) return false;
      return true;
    });
  }, [liveQuery.data, teamId, agentId]);

  const activeSessionId = selectedSessionId ?? filteredLive[0]?.session.id ?? null;

  const markers: MapMarkerItem[] = useMemo(() => {
    const list: MapMarkerItem[] = [];
    filteredLive.forEach((item) => {
      if (!item.lastLocation) return;
      list.push({
        id: item.session.id,
        latitude: item.lastLocation.latitude,
        longitude: item.lastLocation.longitude,
        label: item.session.agent?.name ?? 'Pilot',
        sublabel: `${item.session.agent?.employeeCode ?? ''}${item.isStale ? ' · Last known (offline/stale)' : ' · Live'}`,
        color: item.isStale ? 'amber' : 'emerald',
        selected: item.session.id === activeSessionId,
        onClick: () => setSelectedSessionId(item.session.id),
      });
    });

    // If inspecting a historical ended session without active ping, plot its latest trail point
    if (selectedSessionId && trailQuery.data?.items.length) {
      const latest = trailQuery.data.items[trailQuery.data.items.length - 1];
      const alreadyHasPin = list.some((m) => m.id === selectedSessionId);
      if (!alreadyHasPin) {
        const histSession = sessionsQuery.data?.items.find((s) => s.id === selectedSessionId);
        list.push({
          id: selectedSessionId,
          latitude: latest.latitude,
          longitude: latest.longitude,
          label: histSession?.agent?.name ?? 'Selected Trail End',
          sublabel: formatDateTime(latest.recordedAt),
          color: 'brand',
          selected: true,
        });
      }
    }
    return list;
  }, [filteredLive, activeSessionId, selectedSessionId, trailQuery.data, sessionsQuery.data]);

  const mapCenter: [number, number] = useMemo(() => {
    const selectedMarker = markers.find((m) => m.id === activeSessionId) ?? markers[0];
    if (selectedMarker) return [selectedMarker.latitude, selectedMarker.longitude];
    return [12.9716, 77.5946];
  }, [markers, activeSessionId]);

  const handleEndSession = async () => {
    if (!endingSessionId) return;
    try {
      await endTracking(endingSessionId).unwrap();
      dispatch(pushToast('success', 'Tracking session ended.'));
      setEndingSessionId(null);
    } catch (err) {
      dispatch(pushToast('error', errorMessage(err)));
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <p className="page-eyebrow">Field Force</p>
          <h1 className="page-title">Pilot Live Tracking</h1>
          <p className="page-subtitle">Consent-based real-time Pilot locations, last-known offline coordinates, and movement trails.</p>
        </div>
        <div className="page-actions">
          <button type="button" onClick={() => setRequestOpen(true)} className="btn btn-primary">
            <Plus className="w-4 h-4" /> Request Tracking Session
          </button>
        </div>
      </div>

      {/* Filters */}
      <section className="card p-3 sm:p-4 flex flex-wrap items-center gap-2 filter-grid">
        <select aria-label="Filter by team" value={teamId} onChange={(e) => { setTeamId(e.target.value); setAgentId(''); setPage(1); }} className="control">
          <option value="">All teams</option>
          {teams?.items.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <select aria-label="Filter by Pilot" value={agentId} onChange={(e) => { setAgentId(e.target.value); setPage(1); }} className="control">
          <option value="">All Pilots</option>
          {pilots?.items.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.employeeCode ?? '—'})</option>)}
        </select>
        <select aria-label="Filter by session status" value={status} onChange={(e) => { setStatus(e.target.value as TrackingSessionStatusValue | ''); setPage(1); }} className="control">
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="pending">Pending Consent</option>
          <option value="declined">Declined</option>
          <option value="ended">Ended</option>
        </select>
        <div className="filter-full flex items-center gap-1.5 text-xs text-slate-500 w-full sm:w-auto">
          <span>From</span>
          <input aria-label="From date" type="date" value={fromDate} onChange={(e) => { setFromDate(e.target.value); setPage(1); }} className="control min-w-0 flex-1 sm:flex-none" />
          <span>to</span>
          <input aria-label="To date" type="date" value={toDate} onChange={(e) => { setToDate(e.target.value); setPage(1); }} className="control min-w-0 flex-1 sm:flex-none" />
        </div>
      </section>

      {/* Live Map + Active Pilots */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 card card-pad space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="card-title">Live Pilot Map &amp; Movement Trail</h2>
              <p className="card-subtitle">
                Green pins = active live pings · Amber pins = stale/offline last-known location · Click a session below to view trail
              </p>
            </div>
            <span className="badge bg-emerald-50 text-emerald-700 border-emerald-200">
              <Radio className="w-3 h-3" /> {filteredLive.length} active
            </span>
          </div>

          <LeafletMap
            center={mapCenter}
            zoom={markers.length > 0 ? 13 : 10}
            markers={markers}
            trail={trailQuery.data?.items ?? []}
            className="w-full h-[380px] rounded-xl overflow-hidden border border-slate-200"
            ariaLabel="Live Pilot tracking map"
          />

          {selectedSessionId && trailQuery.data && (
            <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
              <span>Showing movement trail: <strong>{trailQuery.data.items.length}</strong> GPS breadcrumb point(s)</span>
              <button type="button" onClick={() => setSelectedSessionId(null)} className="link">Clear trail selection</button>
            </div>
          )}
        </section>

        <section className="card flex flex-col max-h-[470px]">
          <header className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="card-title">Active Tracking Sessions</h2>
            <Users className="w-4 h-4 text-slate-400" />
          </header>

          {liveQuery.isLoading ? (
            <Spinner label="Loading live Pilots…" />
          ) : liveQuery.error ? (
            <div className="p-4"><ErrorState message={errorMessage(liveQuery.error)} onRetry={liveQuery.refetch} /></div>
          ) : filteredLive.length === 0 ? (
            <div className="p-5">
              <EmptyState compact icon={Navigation} title="No active tracking sessions" hint="Request a tracking session and ask the Pilot to accept consent." />
            </div>
          ) : (
            <div className="divide-y divide-slate-100 overflow-y-auto scroll-thin flex-1">
              {filteredLive.map(({ session, isStale, lastLocation }) => {
                const selected = session.id === selectedSessionId;
                return (
                  <div key={session.id} className={`p-3.5 space-y-2 transition-colors ${selected ? 'bg-brand-50/50' : 'hover:bg-slate-50'}`}>
                    <div className="flex items-start justify-between gap-2">
                      <button type="button" onClick={() => setSelectedSessionId(session.id)} className="text-left min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">{session.agent?.name ?? 'Pilot'}</div>
                        <div className="cell-code">{session.agent?.employeeCode ?? '—'} · {session.team?.name ?? 'No team'}</div>
                      </button>
                      <div className="flex items-center gap-1">
                        {isStale ? (
                          <span className="badge bg-amber-50 text-amber-800 border-amber-200"><AlertTriangle className="w-3 h-3" /> Last known</span>
                        ) : (
                          <span className="badge bg-emerald-50 text-emerald-700 border-emerald-200">Live</span>
                        )}
                      </div>
                    </div>

                    {lastLocation ? (
                      <div className="text-xs text-slate-600 space-y-0.5">
                        <p className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-brand-600 flex-shrink-0" />
                          <span>{formatCoords(lastLocation.latitude, lastLocation.longitude)}</span>
                          {lastLocation.accuracy != null && <span className="text-slate-400">(±{Math.round(lastLocation.accuracy)}m)</span>}
                          <a href={mapsUrl(lastLocation.latitude, lastLocation.longitude)} target="_blank" rel="noreferrer" className="link ml-auto">Map</a>
                        </p>
                        {lastLocation.address && <p className="text-slate-500 pl-5">{lastLocation.address}</p>}
                        <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
                          <Clock className="w-3 h-3" /> Last ping: {formatDateTime(lastLocation.recordedAt)}
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400">Consent accepted — waiting for first GPS ping.</p>
                    )}

                    <div className="flex items-center justify-between pt-1">
                      <button type="button" onClick={() => setSelectedSessionId(session.id)} className="text-xs font-medium text-brand-700 hover:underline">
                        View trail
                      </button>
                      <button
                        type="button"
                        onClick={() => setEndingSessionId(session.id)}
                        className="row-action text-rose-600 hover:bg-rose-50"
                      >
                        <Power className="w-3 h-3" /> Stop
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Date-wise Session History */}
      <section className="card">
        <div className="card-header pb-4 border-b border-slate-100">
          <div>
            <h2 className="card-title">Tracking Session History &amp; Consent Log</h2>
            <p className="card-subtitle">All tracking requests with requester identity, reason, consent status, and time window.</p>
          </div>
          <Activity className="w-4 h-4 text-slate-400" />
        </div>

        {sessionsQuery.isLoading ? (
          <Spinner label="Loading tracking history…" />
        ) : sessionsQuery.error ? (
          <div className="p-4"><ErrorState message={errorMessage(sessionsQuery.error)} onRetry={sessionsQuery.refetch} /></div>
        ) : !sessionsQuery.data || sessionsQuery.data.items.length === 0 ? (
          <div className="p-6"><EmptyState title="No tracking sessions found" hint="Adjust filters or request a new Pilot tracking session." /></div>
        ) : (
          <>
            <div className="table-scroll">
              <table className="data-table table-stack">
                <thead>
                  <tr>
                    <th>Pilot</th>
                    <th>Team</th>
                    <th>Reason</th>
                    <th>Requested By</th>
                    <th>Window</th>
                    <th>Status</th>
                    <th className="text-right">Trail / Action</th>
                  </tr>
                </thead>
                <tbody>
                  {sessionsQuery.data.items.map((s) => (
                    <tr key={s.id}>
                      <td data-stack="head">
                        <div className="cell-primary">{s.agent?.name ?? '—'}</div>
                        <div className="cell-code">{s.agent?.employeeCode ?? '—'}</div>
                      </td>
                      <td data-label="Team" className="text-xs text-slate-600">{s.team?.name ?? '—'}</td>
                      <td data-label="Reason" className="max-w-xs truncate text-xs text-slate-700">{s.reason}</td>
                      <td data-label="Requested By" className="text-xs text-slate-600">{s.requestedBy?.name ?? '—'}</td>
                      <td data-label="Window">
                        <div className="text-xs text-slate-700">{formatDateTime(s.startsAt)}</div>
                        <div className="cell-meta">Ends: {formatDateTime(s.endedAt ?? s.endsAt)}</div>
                      </td>
                      <td data-label="Status">
                        <span className={`badge capitalize ${SESSION_BADGE[s.status]}`}>{s.status}</span>
                      </td>
                      <td data-label="Trail / Action" className="text-right">
                        <div className="inline-flex items-center gap-1">
                          <button type="button" onClick={() => setSelectedSessionId(s.id)} className="row-action text-brand-700 hover:bg-brand-50">
                            Trail
                          </button>
                          {(s.status === 'active' || s.status === 'pending') && (
                            <button type="button" onClick={() => setEndingSessionId(s.id)} className="row-action text-rose-600 hover:bg-rose-50">
                              End
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-slate-100 px-4 py-3">
              <Pagination meta={sessionsQuery.data.meta} onPage={setPage} busy={sessionsQuery.isFetching} />
            </div>
          </>
        )}
      </section>

      {requestOpen && <RequestTrackingModal onClose={() => setRequestOpen(false)} />}
      {endingSessionId && (
        <ConfirmDialog
          title="End tracking session?"
          message="The Pilot's mobile device will stop sharing live coordinates immediately."
          confirmLabel="End session"
          danger
          busy={endState.isLoading}
          onConfirm={handleEndSession}
          onCancel={() => setEndingSessionId(null)}
        />
      )}
    </div>
  );
};
