import { defineConfig, devices } from '@playwright/test';

const port = 4173;
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env['CI']),
  retries: process.env['CI'] ? 1 : 0,
  // Without a graphics card, each world needs several cores for itself
  workers: process.env['CI'] ? 1 : 2,
  // And each drawing of the map takes seconds there: a turn of the camera is some of them
  expect: { timeout: process.env['CI'] ? 15_000 : 5000 },
  reporter: process.env['CI'] ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    // Nobody is listening, and a machine with no sound card can hang when a page that sounds goes away
    storageState: {
      cookies: [],
      origins: [{ origin: baseURL, localStorage: [{ name: 'sound', value: 'off' }] }],
    },
  },
  projects: [
    { name: 'computer', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
    { name: 'safari', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: {
    command: 'node .output/server/index.mjs',
    env: { PORT: String(port) },
    port,
    reuseExistingServer: false,
  },
});
