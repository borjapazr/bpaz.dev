import { defineConfig, devices } from '@playwright/test';

const port = 4173;
/** Another one that is already running: the image that is going to be deployed, or the site on the air. */
const site = process.env['SITE'];
const baseURL = site ?? `http://localhost:${port}`;

/**
 * On a machine with no graphics card, Chrome draws with a program of its own that takes twice as long as the one of Linux,
 * which is what the others use.
 */
const drawing =
  process.env['CI'] && process.platform === 'linux'
    ? { launchOptions: { args: ['--use-angle=gl', '--ignore-gpu-blocklist', '--enable-gpu'] } }
    : {};

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env['CI']),
  retries: process.env['CI'] ? 1 : 0,
  workers: 2,
  // And each drawing of the map takes seconds there: a turn of the camera is some of them
  expect: { timeout: process.env['CI'] ? 15_000 : 5000 },
  // The list too: while a job is running, it is the only way to know which journey is taking its time
  reporter: process.env['CI'] ? [['list'], ['github'], ['html', { open: 'never' }]] : 'list',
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
    { name: 'computer', use: { ...devices['Desktop Chrome'], ...drawing } },
    { name: 'phone', use: { ...devices['Pixel 7'], ...drawing } },
    { name: 'safari', use: { ...devices['Desktop Safari'] } },
    // Most visitors come with one of these in their hand
    { name: 'iphone', use: { ...devices['iPhone 15'] } },
    { name: 'tablet', use: { ...devices['iPad (gen 7) landscape'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    // The one that people have, and not the one of the tests: it is some versions behind
    {
      name: 'chrome',
      use: { ...devices['Desktop Chrome'], ...drawing, channel: process.env['CHROME'] ?? 'chrome' },
    },
  ],
  ...(site
    ? {}
    : {
        webServer: {
          command: 'node .output/server/index.mjs',
          // The same sky every day, and nobody is asked outside
          env: { PORT: String(port), FORECAST: 'off', VERSION: '1.2.3' },
          port,
          reuseExistingServer: false,
        },
      }),
});
