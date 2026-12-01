import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { webTokenStorage } from '@shared/auth/tokenStorage';
import type { TokenStorage } from '@shared/auth/tokenStorage';

const KEY = 'jbconx.crm.token';

/**
 * The single token store used by the whole application (every role).
 * - Native app (Capacitor Android build): Capacitor Preferences, which survives app restarts.
 * - Browser / PWA: web storage (sessionStorage, or localStorage when "keep me signed in" applies).
 * IMPORTANT: Preferences is NOT encrypted storage (SharedPreferences on Android). For stronger protection move to a
 * Keystore-backed secure-storage plugin. The native branch requires a real Android build to exercise.
 */
export const appTokenStorage: TokenStorage = {
  async get() {
    if (Capacitor.isNativePlatform()) {
      const { value } = await Preferences.get({ key: KEY });
      return value;
    }
    return webTokenStorage.get();
  },
  async set(token, remember) {
    if (Capacitor.isNativePlatform()) {
      await Preferences.set({ key: KEY, value: token });
      return;
    }
    await webTokenStorage.set(token, remember);
  },
  async clear() {
    if (Capacitor.isNativePlatform()) {
      await Preferences.remove({ key: KEY });
      return;
    }
    await webTokenStorage.clear();
  },
};

/** True when the app runs inside the Capacitor native shell (sessions there are always persisted). */
export const isNativeApp = (): boolean => Capacitor.isNativePlatform();
