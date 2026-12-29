import { defineConfig } from 'vite-plus';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { createOxlintConfig } from 'guard-ai/oxlint';

const demoOnly = process.env.VITE_DEMO_ONLY === '1';
const apiTarget = (process.env.VITE_API_TARGET || 'http://127.0.0.1:3000').replace(/\/+$/, '');
const wsTarget = apiTarget.replace(/^http/, 'ws');

export default defineConfig({
  plugins: [react(), tailwindcss()],
  lint: createOxlintConfig({ stack: 'tauri' }),
  clearScreen: false,
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: demoOnly
      ? undefined
      : {
          '/api': {
            target: apiTarget,
            changeOrigin: true,
            secure: false,
          },
          '/ws': {
            target: wsTarget,
            ws: true,
            secure: false,
          },
        },
  },
});
