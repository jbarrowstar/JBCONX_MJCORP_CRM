import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

// Smoke tests of the unified application shell. They run against the DEVELOPMENT-ONLY mock API (.env.mock),
// so they need no backend: sign-in for every role, role-aware routing/navigation, legacy URLs and sign-out.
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
