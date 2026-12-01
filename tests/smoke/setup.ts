import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';
import { MOCK_API_ENABLED } from '../../shared/mock/mockMode';
import { resetMockData } from '../../shared/mock/mockBackend';

configure({ asyncUtilTimeout: 10000 });

if (!MOCK_API_ENABLED) {
  throw new Error('Smoke tests need the mock API: run them with `npm run test:smoke` (vitest --mode mock).');
}

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  resetMockData();
});

afterEach(async () => {
  cleanup();
  // Let requests still in flight from the unmounted screens settle (the mock API answers after 120–300 ms).
  // Otherwise a late 401 for the previous test's session would sign the next test's user out of the shared store.
  await new Promise((r) => setTimeout(r, 450));
});
