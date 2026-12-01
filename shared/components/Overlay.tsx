import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

/**
 * Infrastructure for every overlay (modal, bottom sheet, side drawer) in the application.
 *
 * Why a portal: overlays are `position: fixed`, but a fixed element is positioned against its nearest ancestor
 * that has a `transform`, `filter` or `backdrop-filter`, not against the viewport. The app header uses
 * `backdrop-blur`, so a dialog opened from the header (Change password) was laid out inside the 64px header and
 * clipped at the top of the screen. Rendering overlays into <body> makes them independent of where they are opened.
 */
export const OverlayPortal: React.FC<{ children: React.ReactNode }> = ({ children }) =>
  typeof document === 'undefined' ? <>{children}</> : createPortal(children, document.body);

// ── Background scroll lock (reference counted so stacked overlays work) ──────────────────────────
let lockCount = 0;
let saved: { el: HTMLElement; overflow: string }[] = [];

const lock = () => {
  if (lockCount++ > 0) return;
  // The page scrolls inside the shell's <main id="main-content"> (body itself does not scroll in the shell),
  // but the login page and drawers scroll the body, so both are locked.
  const targets = [document.body, document.getElementById('main-content')].filter((el): el is HTMLElement => !!el);
  saved = targets.map((el) => ({ el, overflow: el.style.overflow }));
  targets.forEach((el) => (el.style.overflow = 'hidden'));
};

const unlock = () => {
  if (lockCount === 0 || --lockCount > 0) return;
  saved.forEach(({ el, overflow }) => (el.style.overflow = overflow));
  saved = [];
};

/**
 * Behaviour shared by all overlays while they are open:
 * - locks background scrolling,
 * - closes on Escape (unless `busy`),
 * - moves focus into the dialog and gives it back to the opener on close.
 * Returns a ref for the dialog element.
 */
export const useOverlay = <T extends HTMLElement>(onClose: () => void, busy = false, escape = true) => {
  const ref = useRef<T>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const busyRef = useRef(busy);
  busyRef.current = busy;

  useEffect(() => {
    lock();
    const opener = document.activeElement as HTMLElement | null;
    // Focus the dialog itself unless a field inside already took focus (autoFocus).
    const el = ref.current;
    if (el && !el.contains(document.activeElement)) el.focus({ preventScroll: true });
    return () => {
      unlock();
      if (opener && typeof opener.focus === 'function' && document.contains(opener)) opener.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    if (!escape) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || busyRef.current) return;
      // Only the top-most overlay reacts (overlays opened later are later in <body>).
      const dialogs = document.querySelectorAll('[data-overlay]');
      if (dialogs.length && dialogs[dialogs.length - 1] !== ref.current?.closest('[data-overlay]')) return;
      closeRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [escape]);

  return ref;
};
