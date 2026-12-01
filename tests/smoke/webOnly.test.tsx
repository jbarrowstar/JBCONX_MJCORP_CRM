import { readFileSync } from 'fs';
import { resolve } from 'path';
import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { getCurrentLocation } from '../../src/device/geolocation';
import { PILOT, TOKEN_KEY, loginToken, renderApp } from './helpers';

const setGeolocation = (value: unknown) => Object.defineProperty(navigator, 'geolocation', { configurable: true, value });
const setSecure = (value: boolean | undefined) => Object.defineProperty(window, 'isSecureContext', { configurable: true, value });

afterEach(() => {
  setSecure(undefined);
  setGeolocation(undefined);
});

describe('web-only application', () => {
  it('has no native (Capacitor / Android) dependencies', () => {
    const pkg = JSON.parse(readFileSync(resolve(__dirname, '../../package.json'), 'utf8')) as Record<string, Record<string, string>>;
    const all = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    expect(all.filter((d) => d.startsWith('@capacitor/'))).toEqual([]);
  });
});

describe('browser geolocation (src/device/geolocation.ts)', () => {
  it('returns a real fix from navigator.geolocation', async () => {
    setSecure(true);
    setGeolocation({ getCurrentPosition: (ok: (p: unknown) => void) => ok({ coords: { latitude: 12.97, longitude: 77.59, accuracy: 12 } }) });
    await expect(getCurrentLocation()).resolves.toEqual({ ok: true, latitude: 12.97, longitude: 77.59, accuracy: 12 });
  });

  it('refuses honestly on an insecure (plain http) page instead of asking the browser', async () => {
    setSecure(false);
    let asked = false;
    setGeolocation({ getCurrentPosition: () => { asked = true; } });
    const r = await getCurrentLocation();
    expect(r).toMatchObject({ ok: false, reason: 'insecure' });
    expect(asked).toBe(false);
  });

  it.each([
    [undefined, 'unsupported'],
    [{ getCurrentPosition: (_: unknown, err: (e: unknown) => void) => err({ code: 1 }) }, 'denied'],
    [{ getCurrentPosition: (_: unknown, err: (e: unknown) => void) => err({ code: 2 }) }, 'unavailable'],
    [{ getCurrentPosition: (_: unknown, err: (e: unknown) => void) => err({ code: 3 }) }, 'timeout'],
  ])('reports %#: %s without inventing coordinates', async (geo, reason) => {
    setSecure(true);
    setGeolocation(geo);
    const r = await getCurrentLocation();
    expect(r).toMatchObject({ ok: false, reason });
    expect(r).not.toHaveProperty('latitude');
  });
});

describe('visit photos through the browser', () => {
  it('offers the phone camera (capture) and the gallery (multiple files) as two plain file inputs', async () => {
    window.localStorage.setItem(TOKEN_KEY, await loginToken(PILOT.email));
    const ctx = renderApp('/agent/visits');
    await ctx.user.click(await screen.findByRole('button', { name: /Record visit/ }));
    const sheet = await screen.findByRole('dialog', { name: 'Record visit' });
    const camera = within(sheet).getByTestId('photo-camera-input');
    const gallery = within(sheet).getByTestId('photo-input');
    expect(camera).toHaveAttribute('type', 'file');
    expect(camera).toHaveAttribute('capture', 'environment');
    expect(camera).toHaveAttribute('accept', 'image/*');
    expect(gallery).toHaveAttribute('multiple');
    expect(gallery).not.toHaveAttribute('capture');
    expect(within(sheet).getByRole('button', { name: /Take photo/ })).toBeInTheDocument();
    expect(within(sheet).getByRole('button', { name: /Choose photos/ })).toBeInTheDocument();
  });
});
