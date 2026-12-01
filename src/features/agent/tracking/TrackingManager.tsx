import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, MapPin, Power, Radio, ShieldAlert } from 'lucide-react';
import { formatDateTime } from '@shared/api/crm';
import { normalizeError } from '@shared/api/errors';
import { Sheet } from '../../../components/common/Sheet';
import { getCurrentLocation } from '../../../device/geolocation';
import { useAppDispatch } from '../../../redux/hooks';
import { pushToast } from '../../../redux/slices/toastSlice';
import {
  useAcceptTrackingSessionMutation,
  useDeclineTrackingSessionMutation,
  useEndTrackingSessionMutation,
  useGetMyTrackingSessionsQuery,
  usePostLocationEventsMutation,
} from '../../../redux/services/fieldApi';

export const TrackingManager: React.FC = () => {
  const dispatch = useAppDispatch();
  const { data: sessions, refetch } = useGetMyTrackingSessionsQuery(undefined, { pollingInterval: 15000 });

  const [acceptSession, acceptState] = useAcceptTrackingSessionMutation();
  const [declineSession, declineState] = useDeclineTrackingSessionMutation();
  const [endSession, endState] = useEndTrackingSessionMutation();
  const [postEvents] = usePostLocationEventsMutation();

  const [lastPingAt, setLastPingAt] = useState<string | null>(null);
  const [gpsWarning, setGpsWarning] = useState<string | null>(null);
  const [networkWarning, setNetworkWarning] = useState<string | null>(null);

  const nowMs = Date.now();
  const activeSession = sessions?.find(
    (s) => s.status === 'active' && new Date(s.endsAt).getTime() > nowMs,
  ) ?? null;

  const pendingSession = sessions?.find(
    (s) => s.status === 'pending' && new Date(s.endsAt).getTime() > nowMs,
  ) ?? null;

  const sendPing = useCallback(async (sessionId: string) => {
    const loc = await getCurrentLocation(12000);
    if (!loc.ok) {
      setGpsWarning(loc.message);
      return;
    }
    setGpsWarning(null);
    try {
      await postEvents({
        sessionId,
        events: [
          {
            latitude: loc.latitude,
            longitude: loc.longitude,
            accuracy: Math.round(loc.accuracy),
            recordedAt: new Date().toISOString(),
          },
        ],
      }).unwrap();
      setNetworkWarning(null);
      setLastPingAt(new Date().toISOString());
    } catch (err) {
      const apiErr = normalizeError(err);
      if (apiErr.status === 404 || apiErr.status === 409) {
        void refetch();
      } else {
        setNetworkWarning('Network unreachable — server retains your last known location until connection returns.');
      }
    }
  }, [postEvents, refetch]);

  useEffect(() => {
    if (!activeSession) {
      setGpsWarning(null);
      setNetworkWarning(null);
      return;
    }
    const intervalMs = Math.max(activeSession.intervalSeconds || 30, 10) * 1000;
    void sendPing(activeSession.id);
    const timer = window.setInterval(() => {
      void sendPing(activeSession.id);
    }, intervalMs);
    // Web app: browsers throttle or pause timers while the tab is hidden or the phone is locked. Send a fresh fix as
    // soon as the Pilot comes back to the page so the server is up to date immediately.
    const onVisible = () => {
      if (document.visibilityState === 'visible') void sendPing(activeSession.id);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [activeSession?.id, activeSession?.intervalSeconds, sendPing]);

  const handleAccept = async (id: string) => {
    try {
      await acceptSession(id).unwrap();
      dispatch(pushToast('success', 'Live location sharing started.'));
    } catch (err) {
      dispatch(pushToast('error', normalizeError(err).message));
    }
  };

  const handleDecline = async (id: string) => {
    try {
      await declineSession(id).unwrap();
      dispatch(pushToast('info', 'Tracking request declined.'));
    } catch (err) {
      dispatch(pushToast('error', normalizeError(err).message));
    }
  };

  const handleStop = async (id: string) => {
    try {
      await endSession(id).unwrap();
      dispatch(pushToast('info', 'Live location sharing stopped.'));
    } catch (err) {
      dispatch(pushToast('error', normalizeError(err).message));
    }
  };

  return (
    <>
      {activeSession && (
        <div
          role="status"
          aria-live="polite"
          data-testid="active-tracking-banner"
          className="mb-4 rounded-xl bg-emerald-950 text-white px-4 py-3 shadow-sm space-y-2"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <Radio className="w-4 h-4 text-emerald-400 animate-pulse flex-shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs font-semibold tracking-wide uppercase text-emerald-300">
                  Live Tracking Active
                </p>
                <p className="text-xs text-slate-200 mt-0.5">
                  Requested by {activeSession.requestedBy?.name ?? 'Manager'} · Ends {formatDateTime(activeSession.endsAt)}
                </p>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Reason: {activeSession.reason}
                  {lastPingAt ? ` · Last sent: ${formatDateTime(lastPingAt)}` : ''}
                </p>
                <p className="text-[11px] text-emerald-200/80 mt-0.5">
                  Keep the CRM open in your browser: location is shared only while this page is open.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleStop(activeSession.id)}
              disabled={endState.isLoading}
              className="btn btn-sm bg-rose-600 hover:bg-rose-700 text-white border-0 flex-shrink-0"
            >
              <Power className="w-3.5 h-3.5" />
              {endState.isLoading ? 'Stopping…' : 'Stop'}
            </button>
          </div>

          {(gpsWarning || networkWarning) && (
            <div className="rounded-lg bg-amber-900/60 border border-amber-500/40 px-3 py-2 text-xs text-amber-100 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-300" />
              <span>{gpsWarning || networkWarning}</span>
            </div>
          )}
        </div>
      )}

      {pendingSession && !activeSession && (
        <Sheet
          title="Live Location Tracking Request"
          onClose={() => { /* explicit consent decision required: Accept or Decline */ }}
          busy={acceptState.isLoading || declineState.isLoading}
        >
          <div className="p-5 space-y-4">
            <div className="flex items-start gap-3 rounded-xl bg-brand-50 border border-brand-200 p-3.5">
              <ShieldAlert className="w-5 h-5 text-brand-700 flex-shrink-0 mt-0.5" />
              <div className="text-xs text-slate-700 space-y-1">
                <p className="font-semibold text-slate-900">
                  {pendingSession.requestedBy?.name ?? 'Management'} requested temporary live tracking
                </p>
                <p>Reason: <strong>{pendingSession.reason}</strong></p>
                <p className="text-slate-600">
                  Expires automatically at {formatDateTime(pendingSession.endsAt)} (ping interval: every {pendingSession.intervalSeconds}s). You can stop sharing at any time.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500">
              <MapPin className="w-4 h-4 text-slate-400" />
              <span>Your location is only shared while this session is active after you tap Accept, and only while the CRM is open in your browser. Your browser will ask for location permission.</span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleDecline(pendingSession.id)}
                disabled={acceptState.isLoading || declineState.isLoading}
                className="btn btn-secondary h-11"
              >
                {declineState.isLoading ? 'Declining…' : 'Decline'}
              </button>
              <button
                type="button"
                onClick={() => handleAccept(pendingSession.id)}
                disabled={acceptState.isLoading || declineState.isLoading}
                className="btn btn-primary h-11"
              >
                {acceptState.isLoading ? 'Starting…' : 'Accept & Share'}
              </button>
            </div>
          </div>
        </Sheet>
      )}
    </>
  );
};
