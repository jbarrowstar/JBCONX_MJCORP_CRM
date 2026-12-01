import React from 'react';
import { X } from 'lucide-react';
import { OverlayPortal, useOverlay } from '@shared/components/Overlay';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  busy?: boolean;
}

const SIZES = { sm: 'sm:max-w-sm', md: 'sm:max-w-lg', lg: 'sm:max-w-2xl' } as const;

/**
 * Application dialog.
 * - Rendered into <body> (see OverlayPortal), so it is always laid out against the viewport.
 * - Phones: bottom sheet, full width, at most the visible height minus the top safe area.
 *   Larger screens: centred card, at most 88% of the visible height.
 * - Header stays fixed; the body scrolls. Forms put their buttons in a `.modal-actions` row, which stays pinned
 *   to the bottom of the dialog while the fields scroll, so Cancel / Save are always reachable.
 * - Escape and the close button close it (not while `busy`); background scrolling is locked while open.
 */
export const Modal: React.FC<ModalProps> = ({ title, onClose, children, size = 'md', busy }) => {
  const ref = useOverlay<HTMLDivElement>(onClose, !!busy);

  return (
    <OverlayPortal>
      <div data-overlay className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
        <div className="absolute inset-0 bg-slate-950/40 animate-fade-in" aria-hidden />
        <div
          ref={ref}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          tabIndex={-1}
          className={`relative w-full ${SIZES[size]} flex flex-col bg-white border border-slate-200 shadow-overlay overflow-hidden outline-none
            rounded-t-2xl sm:rounded-xl animate-slide-up
            overlay-panel`}
        >
          <div className="sm:hidden mx-auto mt-2 h-1 w-10 rounded-full bg-slate-200 flex-shrink-0" aria-hidden />
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-4 flex-shrink-0">
            <h2 className="text-[15px] font-semibold text-slate-900 truncate">{title}</h2>
            <button type="button" onClick={onClose} disabled={busy} aria-label="Close" className="icon-btn -mr-2 w-9 h-9 flex-shrink-0">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="modal-body flex-1 min-h-0 overflow-y-auto overscroll-contain scroll-thin pb-[env(safe-area-inset-bottom)] sm:pb-0">
            {children}
          </div>
        </div>
      </div>
    </OverlayPortal>
  );
};
