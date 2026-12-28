import { defineConfig } from '@playwright/test';
// Tests run against dist/ with the real security headers. Run `npm run build` first.
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4399',
    launchOptions: { executablePath: process.env.CHROME_PATH || undefined },
  },
  webServer: { command: 'node scripts/serve.mjs', url: 'http://localhost:4399', env: { PORT: '4399' }, reuseExistingServer: false },
});
