import React, { useState } from 'react';
import { Crosshair, ExternalLink, MapPin, Navigation, X } from 'lucide-react';
import type { LeadDto } from '../api/crm';
import { formatDateTime } from '../api/crm';
import { directionsUrl, formatCoords, mapsUrl } from '../api/fieldwork';
import { LeafletMap } from './LeafletMap';
import { OverlayPortal, useOverlay } from './Overlay';

export interface CustomerLocationPayload {
  latitude: number;
  longitude: number;
  accuracy?: number;
  permanentAddress: string;
  city: string;
  state: string;
  postalCode?: string;
  source: 'gps' | 'manual';
}

export interface GpsCaptureResult {
  latitude: number;
  longitude: number;
  accuracy?: number;
}

interface CustomerLocationModalProps {
  lead: LeadDto;
  onClose: () => void;
  onSave: (payload: CustomerLocationPayload) => Promise<void>;
  captureGps?: () => Promise<GpsCaptureResult>;
}

const defaultBrowserGps = (): Promise<GpsCaptureResult> =>
  new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('GPS geolocation is not supported on this device/browser. Please pick the pin on the map or enter coordinates manually.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
          accuracy: typeof pos.coords.accuracy === 'number' ? Math.round(pos.coords.accuracy) : undefined,
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('Location permission was denied. Allow GPS access or click on the map to mark the customer location manually.'));
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          reject(new Error('GPS signal is unavailable right now. Please place the pin on the map or enter the permanent address manually.'));
        } else {
          reject(new Error('GPS request timed out. Move to an open area or place the pin manually on the map.'));
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
    );
  });

export const CustomerLocationModal: React.FC<CustomerLocationModalProps> = ({
  lead,
  onClose,
  onSave,
  captureGps,
}) => {
  const existing = lead.customerLocation;

  const [lat, setLat] = useState<string>(existing ? String(existing.latitude) : '');
  const [lng, setLng] = useState<string>(existing ? String(existing.longitude) : '');
  const [accuracy, setAccuracy] = useState<number | undefined>(existing?.accuracy ?? undefined);
  const [source, setSource] = useState<'gps' | 'manual'>(existing?.source ?? 'manual');
  const [permanentAddress, setPermanentAddress] = useState<string>(existing?.permanentAddress ?? lead.address ?? '');
  const [city, setCity] = useState<string>(existing?.city ?? lead.city ?? '');
  const [state, setState] = useState<string>(existing?.state ?? lead.state ?? '');
  const [postalCode, setPostalCode] = useState<string>(existing?.postalCode ?? '');
  const [confirmed, setConfirmed] = useState<boolean>(false);

  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const dialogRef = useOverlay<HTMLDivElement>(onClose, saving);
  const [err, setErr] = useState<string | null>(null);

  const parsedLat = Number(lat);
  const parsedLng = Number(lng);
  const hasValidCoords =
    lat.trim() !== '' &&
    lng.trim() !== '' &&
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng) &&
    parsedLat >= -90 &&
    parsedLat <= 90 &&
    parsedLng >= -180 &&
    parsedLng <= 180;

  const handleCaptureGps = async () => {
    setErr(null);
    setLocating(true);
    try {
      const gps = await (captureGps ?? defaultBrowserGps)();
      setLat(String(gps.latitude));
      setLng(String(gps.longitude));
      setAccuracy(gps.accuracy);
      setSource('gps');
      setConfirmed(false);
    } catch (e) {
      setErr((e as Error).message || 'Unable to capture GPS location.');
    } finally {
      setLocating(false);
    }
  };

  const handleMapPick = (pickedLat: number, pickedLng: number) => {
    setLat(String(pickedLat));
    setLng(String(pickedLng));
    setSource('manual');
    setConfirmed(false);
    setErr(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (!hasValidCoords) {
      setErr('Capture customer GPS, click the map to drop a pin, or enter valid latitude/longitude coordinates.');
      return;
    }
    if (permanentAddress.trim().length < 3) {
      setErr('Enter the customer permanent address (at least 3 characters).');
      return;
    }
    if (!city.trim() || !state.trim()) {
      setErr('City and state are required.');
      return;
    }
    if (!confirmed) {
      setErr('Please confirm the customer location pin on the map before saving.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        latitude: parsedLat,
        longitude: parsedLng,
        ...(accuracy !== undefined ? { accuracy } : {}),
        permanentAddress: permanentAddress.trim(),
        city: city.trim(),
        state: state.trim(),
        ...(postalCode.trim() ? { postalCode: postalCode.trim() } : {}),
        source,
      });
      onClose();
    } catch (e) {
      setErr((e as Error).message || 'Could not save customer location.');
    } finally {
      setSaving(false);
    }
  };

  const mapCenter: [number, number] = hasValidCoords ? [parsedLat, parsedLng] : [20.5937, 78.9629];

  return (
    <OverlayPortal>
    <div data-overlay className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-slate-950/45 animate-fade-in" aria-hidden onClick={() => !saving && onClose()} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Save Customer Location"
        tabIndex={-1}
        className="relative bg-white w-full sm:max-w-2xl rounded-t-2xl sm:rounded-xl shadow-overlay border border-slate-200 overflow-hidden overlay-panel flex flex-col animate-slide-up outline-none"
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-4 flex-shrink-0">
          <div>
            <h2 className="text-[15px] font-semibold text-slate-900">Save Customer Permanent Location</h2>
            <p className="text-xs text-slate-500 mt-0.5">{lead.customerName} · {lead.leadCode}</p>
          </div>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close" className="icon-btn -mr-2 w-8 h-8">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body flex-1 min-h-0 p-5 overflow-y-auto overscroll-contain scroll-thin space-y-4">
          {err && (
            <div role="alert" className="text-[13px] text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2.5">
              {err}
            </div>
          )}

          <div className="rounded-lg bg-brand-50/60 border border-brand-100 p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-700">
              <p className="font-semibold text-slate-900">Explicit customer confirmation required</p>
              <p className="text-slate-600 mt-0.5">
                Capture device GPS at the customer site or click on the map to adjust the pin manually.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCaptureGps}
              disabled={locating || saving}
              className="btn btn-secondary btn-sm"
            >
              <Crosshair className="w-3.5 h-3.5" />
              {locating ? 'Requesting GPS…' : 'Capture Customer GPS'}
            </button>
          </div>

          <LeafletMap
            center={mapCenter}
            zoom={hasValidCoords ? 16 : 5}
            interactivePin
            onPickLocation={handleMapPick}
            markers={
              hasValidCoords
                ? [
                    {
                      id: 'customer-pin',
                      latitude: parsedLat,
                      longitude: parsedLng,
                      label: lead.customerName,
                      sublabel: permanentAddress || `${city}, ${state}`,
                      color: 'emerald',
                      selected: true,
                    },
                  ]
                : []
            }
            className="w-full h-56 rounded-xl overflow-hidden border border-slate-200"
            ariaLabel="Customer permanent location confirmation map"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-brand-600" />
              <span>
                {hasValidCoords ? `Pin: ${formatCoords(parsedLat, parsedLng)}` : 'No coordinates selected yet — click the map or capture GPS'}
              </span>
              {accuracy !== undefined && (
                <span className="badge bg-slate-100 text-slate-700 border-slate-200">±{accuracy}m</span>
              )}
              <span className="badge bg-slate-100 text-slate-600 border-slate-200">
                {source === 'gps' ? 'GPS' : 'Manual pin'}
              </span>
            </div>
            {hasValidCoords && (
              <div className="flex items-center gap-3">
                <a
                  href={mapsUrl(parsedLat, parsedLng)}
                  target="_blank"
                  rel="noreferrer"
                  className="link inline-flex items-center gap-1"
                >
                  Open map <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href={directionsUrl(parsedLat, parsedLng)}
                  target="_blank"
                  rel="noreferrer"
                  className="link inline-flex items-center gap-1"
                >
                  <Navigation className="w-3 h-3" /> Directions
                </a>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="cust-lat">Latitude *</label>
              <input
                id="cust-lat"
                type="number"
                step="any"
                value={lat}
                onChange={(e) => { setLat(e.target.value); setSource('manual'); setConfirmed(false); }}
                placeholder="e.g. 12.9716"
                className="control w-full"
              />
            </div>
            <div>
              <label className="label" htmlFor="cust-lng">Longitude *</label>
              <input
                id="cust-lng"
                type="number"
                step="any"
                value={lng}
                onChange={(e) => { setLng(e.target.value); setSource('manual'); setConfirmed(false); }}
                placeholder="e.g. 77.5946"
                className="control w-full"
              />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="cust-perm-address">Permanent Address *</label>
            <textarea
              id="cust-perm-address"
              rows={2}
              value={permanentAddress}
              onChange={(e) => setPermanentAddress(e.target.value)}
              placeholder="House/Building, street, landmark"
              className="control w-full"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="label" htmlFor="cust-city">City *</label>
              <input id="cust-city" value={city} onChange={(e) => setCity(e.target.value)} className="control w-full" />
            </div>
            <div>
              <label className="label" htmlFor="cust-state">State *</label>
              <input id="cust-state" value={state} onChange={(e) => setState(e.target.value)} className="control w-full" />
            </div>
            <div>
              <label className="label" htmlFor="cust-postal">Postal Code</label>
              <input id="cust-postal" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} placeholder="560001" className="control w-full" />
            </div>
          </div>

          {existing && (
            <p className="text-xs text-slate-500">
              Previously saved: {formatDateTime(existing.capturedAt)} ({existing.source === 'gps' ? 'GPS' : 'Manual'})
            </p>
          )}

          <label className="flex items-start gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="checkbox mt-0.5"
            />
            <span className="text-xs text-slate-700">
              I confirm this map pin and address represent the customer&apos;s permanent location provided/verified for this enquiry.
            </span>
          </label>

          <div className="modal-actions">
            <button type="button" onClick={onClose} disabled={saving} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving || !confirmed} className="btn btn-primary">
              {saving ? 'Saving location…' : 'Confirm & Save Location'}
            </button>
          </div>
        </form>
      </div>
    </div>
    </OverlayPortal>
  );
};
