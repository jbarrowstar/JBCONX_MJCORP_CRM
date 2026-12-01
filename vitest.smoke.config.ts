import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

// Smoke tests of the unified application. They run against the DEVELOPMENT-ONLY mock API, so they need no backend:
// sign-in for every role, role-aware routing/navigation, legacy URLs, sign-out, overlays and dialogs.
process.env.VITE_ENABLE_MOCK_AUTH ??= 'true';

export default defineConfig({
  mode: 'mock',
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@shared': path.resolve(__dirname, './shared'),
    },
  },
  test: {
    environment: 'happy-dom',
    environmentOptions: { happyDOM: { url: 'http://localhost:3000', width: 1280, height: 800 } },
    setupFiles: ['tests/smoke/setup.ts'],
    include: ['tests/smoke/**/*.test.tsx'],
    testTimeout: 30000,
    fileParallelism: false,
  },
});
