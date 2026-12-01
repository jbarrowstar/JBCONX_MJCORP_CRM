import React, { useState } from 'react';
import { FlaskConical, RotateCcw, ChevronDown } from 'lucide-react';

/**
 * DEVELOPMENT-ONLY indicator shown while the mock API is active, so nobody mistakes sample data for real CRM data.
 * Rendered only when MOCK_API_ENABLED is true (never in production builds).
 * Phones: a compact pill (above the bottom navigation bar when one is shown); larger screens: bottom-right corner.
 */
export const MockModeBanner: React.FC<{ aboveBottomNav?: boolean }> = ({ aboveBottomNav = true }) => {
  const [open, setOpen] = useState(false);

  const reset = async () => {
    if (!window.confirm('Reset all mock data in this browser back to the sample data? You will be signed out.')) return;
    const { resetMockData } = await import('./mockBackend');
    resetMockData();
    try {
      window.localStorage.removeItem('jbconx.crm.token');
      window.sessionStorage.removeItem('jbconx.crm.token');
    } catch {
      /* ignore */
    }
    window.location.assign('/login');
  };

  return (
    <div className={`fixed right-3 ${aboveBottomNav ? 'bottom-[calc(4.75rem+env(safe-area-inset-bottom))]' : 'bottom-3'} md:bottom-3 z-[44] max-w-[calc(100vw-1.5rem)] text-xs flex flex-col items-end pointer-events-none [&>*]:pointer-events-auto`}>
      {open && (
        <div className="mb-2 w-72 max-w-full rounded-lg border border-amber-300 bg-white p-3 shadow-raised text-slate-700 animate-slide-up">
          <p className="font-semibold text-slate-900">Mock mode (development only)</p>
          <p className="mt-1">
            The CRM backend is not used. Data is sample data stored in this browser only, shared by every role you sign
            in as. Nothing is saved to MongoDB.
          </p>
          <button type="button" onClick={() => void reset()} className="btn btn-secondary btn-sm mt-3 w-full">
            <RotateCcw className="w-3.5 h-3.5" /> Reset mock data
          </button>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50/95 px-2.5 py-1 sm:px-3 sm:py-1.5 font-semibold text-amber-900 shadow-card hover:bg-amber-100"
        aria-expanded={open}
        aria-label="Mock mode details"
      >
        <FlaskConical className="w-3.5 h-3.5" />
        <span>MOCK<span className="hidden sm:inline"> MODE · sample data</span></span>
        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
    </div>
  );
};
