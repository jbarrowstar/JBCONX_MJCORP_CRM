/**
 * Where the JWT lives between page loads.
 * The CRM is a web application: sessionStorage by default (tab only), localStorage when the user ticks
 * "Keep me signed in" (Pilots are always kept signed in on their phone's browser).
 * NOTE: neither is encrypted storage. Anything readable by script on the page (XSS) can read the token,
 * so keep third-party scripts out of the app and keep the CSP tight.
 */
export interface TokenStorage {
  get(): Promise<string | null>;
  set(token: string, remember: boolean): Promise<void>;
  clear(): Promise<void>;
}

const KEY = 'jbconx.crm.token';

const safe = <T,>(fn: () => T, fallback: T): T => {
  try {
    return fn();
  } catch {
    return fallback; // storage can be unavailable (private mode, blocked)
  }
};

export const webTokenStorage: TokenStorage = {
  async get() {
    return safe(() => window.localStorage.getItem(KEY) ?? window.sessionStorage.getItem(KEY), null);
  },
  async set(token, remember) {
    safe(() => {
      window.localStorage.removeItem(KEY);
      window.sessionStorage.removeItem(KEY);
      (remember ? window.localStorage : window.sessionStorage).setItem(KEY, token);
    }, undefined);
  },
  async clear() {
    safe(() => {
      window.localStorage.removeItem(KEY);
      window.sessionStorage.removeItem(KEY);
    }, undefined);
  },
};
