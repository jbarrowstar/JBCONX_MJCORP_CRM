import React from 'react';
import { X } from 'lucide-react';
import { OverlayPortal, useOverlay } from '@shared/components/Overlay';

/**
 * Pilot bottom sheet: full width on phones (slides up from the bottom), centred card from `sm` up.
 * Same overlay behaviour as Modal: rendered into <body>, background scroll locked, Escape / backdrop tap close it,
 * height capped to the visible viewport (keyboard and safe areas included), content scrolls inside.
 */
export const Sheet: React.FC<{ title: string; onClose: () => void; children: React.ReactNode; busy?: boolean; tall?: boolean }> = ({ title, onClose, children, busy, tall }) => {
  const ref = useOverlay<HTMLDivElement>(onClose, !!busy);

  return (
    <OverlayPortal>
      <div data-overlay className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
        <div className="absolute inset-0 bg-slate-950/40 animate-fade-in" onClick={() => !busy && onClose()} aria-hidden />
        <div
          ref={ref}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          tabIndex={-1}
          className={`relative bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-xl shadow-overlay border border-slate-200 flex flex-col overflow-hidden outline-none animate-slide-up
            overlay-panel
            ${tall ? 'overlay-panel-tall' : ''}`}
        >
          <div className="sm:hidden mx-auto mt-2 h-1 w-10 rounded-full bg-slate-200 flex-shrink-0" aria-hidden />
          <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-100 flex-shrink-0">
            <h2 className="text-[15px] font-semibold text-slate-900 truncate">{title}</h2>
            <button type="button" onClick={onClose} disabled={busy} aria-label="Close" className="icon-btn -mr-2 w-9 h-9 flex-shrink-0"><X className="w-4 h-4" /></button>
          </div>
          <div className="modal-body overflow-y-auto overscroll-contain scroll-thin flex-1 min-h-0 pb-[env(safe-area-inset-bottom)] sm:pb-0">{children}</div>
        </div>
      </div>
    </OverlayPortal>
  );
};

export const fieldClass = 'control w-full h-11 text-sm';
export const labelClass = 'label';
