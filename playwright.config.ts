import { defineConfig, devices } from "@playwright/test";

const PORT = 3200;

/**
 * End-to-end tests run against a production build with SAANS_FIXTURE=1 (a synthetic winter
 * day instead of live data) and no Gemini key, so they are repeatable and free.
 * PLAYWRIGHT_CHANNEL=chrome uses the installed Chrome instead of a downloaded browser.
 */
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 30_000,
  retries: 0,
  // A small laptop runs the server and browsers together; two workers keep timings stable.
  workers: 2,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: process.env.PLAYWRIGHT_CHANNEL || undefined } },
    { name: "phone", use: { ...devices["Pixel 7"], channel: process.env.PLAYWRIGHT_CHANNEL || undefined } },
  ],
  webServer: {
    command: `npx next build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    timeout: 240_000,
    reuseExistingServer: false,
    env: { SAANS_FIXTURE: "1", GEMINI_API_KEY: "" },
  },
});
