import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 240_000,
  expect: { timeout: 15_000 },
  workers: 1,
  reporter: [['list']],
  use: { trace: 'retain-on-failure' },
  webServer: {
    command: 'node tests/fixtures/server.mjs 4317',
    url: 'http://localhost:4317/article.html',
    reuseExistingServer: true,
  },
});
