import { useEffect, useState } from 'react';

const query = (q: string, fallback: boolean): boolean =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(q).matches : fallback;

/** Live result of a CSS media query (falls back to `fallback` where matchMedia is unavailable, e.g. some test DOMs). */
export const useMediaQuery = (q: string, fallback = true): boolean => {
  const [matches, setMatches] = useState(() => query(q, fallback));
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia(q);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener?.('change', onChange);
    return () => mql.removeEventListener?.('change', onChange);
  }, [q]);
  return matches;
};

/** Tailwind breakpoints used by the application shell. */
export const BREAKPOINTS = { md: '(min-width: 768px)', lg: '(min-width: 1024px)' } as const;
