import { defineConfig } from '@playwright/test';

// Needs the API (http://localhost:5070) and its database already running.
// Vite is started here unless it is already up.
export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://localhost:5173' },
  webServer: {
    command: 'pnpm dev',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
  },
});
