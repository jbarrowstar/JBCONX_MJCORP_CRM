export type LocationFailure = 'insecure' | 'unsupported' | 'denied' | 'unavailable' | 'timeout';

export type LocationResult =
  | { ok: true; latitude: number; longitude: number; accuracy: number }
  | { ok: false; reason: LocationFailure; message: string };

const MESSAGES: Record<LocationFailure, string> = {
  insecure: 'Location needs a secure connection. Open the CRM over https:// (or http://localhost during development) and try again.',
  unsupported: 'This browser cannot provide a location.',
  denied: 'Location permission was denied. Allow location access for this site in your browser settings (the lock icon next to the address), then try again.',
  unavailable: 'Your location could not be determined. Turn on location services, move to an open area and try again.',
  timeout: 'Finding your location took too long. Try again.',
};

const fail = (reason: LocationFailure): LocationResult => ({ ok: false, reason, message: MESSAGES[reason] });

const classify = (e: unknown): LocationFailure => {
  const code = (e as { code?: number | string })?.code;
  const msg = String((e as { message?: string })?.message ?? '').toLowerCase();
  if (code === 1 || code === 'PERMISSION_DENIED' || msg.includes('denied') || msg.includes('permission')) return 'denied';
  if (code === 3 || msg.includes('timeout') || msg.includes('timed out')) return 'timeout';
  return 'unavailable';
};

/**
 * One real GPS fix from the browser Geolocation API, or an explicit failure. Never returns invented coordinates.
 * Used by attendance check-in / check-out, customer visits, customer location capture and live Pilot tracking.
 * Browsers only expose location on secure origins (https:// or http://localhost) and after the user allows it.
 */
export const getCurrentLocation = async (timeoutMs = 15000): Promise<LocationResult> => {
  try {
    if (typeof window !== 'undefined' && window.isSecureContext === false) return fail('insecure');
    if (typeof navigator === 'undefined' || !navigator.geolocation) return fail('unsupported');
    return await new Promise<LocationResult>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ ok: true, latitude: pos.coords.latitude, longitude: pos.coords.longitude, accuracy: pos.coords.accuracy }),
        (err) => resolve(fail(classify(err))),
        { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 0 }
      );
    });
  } catch (e) {
    return fail(classify(e));
  }
};
