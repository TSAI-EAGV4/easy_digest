import { defineConfig } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// The tests never touch the real research library.
const library = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'easydigest-library-')), 'library.json');

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 240_000,
  expect: { timeout: 15_000 },
  workers: 1,
  reporter: [['list']],
  use: { trace: 'retain-on-failure', actionTimeout: 60_000 },
  webServer: [
    {
      command: 'node tests/fixtures/server.mjs 4317',
      url: 'http://localhost:4317/article.html',
      reuseExistingServer: true,
    },
    {
      command: 'server/.venv/bin/python server/main.py',
      port: 8766, // as in the test build; your own server can keep running
      reuseExistingServer: false,
      env: { EASYDIGEST_LIBRARY: library, EASYDIGEST_PORT: '8766' },
    },
  ],
});
