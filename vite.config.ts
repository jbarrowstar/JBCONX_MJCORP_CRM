import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // `npm run dev:mock` (vite --mode mock) switches on the DEVELOPMENT-ONLY mock API without needing a committed env
  // file. An explicit VITE_ENABLE_MOCK_AUTH (shell or local .env file) still wins. Production builds never include
  // the mock (see shared/mock/mockMode.ts).
  if (mode === 'mock' && process.env.VITE_ENABLE_MOCK_AUTH === undefined) {
    process.env.VITE_ENABLE_MOCK_AUTH = 'true';
  }

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
        '@shared': path.resolve(__dirname, './shared'),
      },
    },
    server: {
      port: 3000,
      host: true,
    },
  };
});
