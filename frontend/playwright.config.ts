import { defineConfig, devices } from "@playwright/test";

process.env.PLAYWRIGHT_BROWSERS_PATH ??= ".cache/ms-playwright";
const baseURL = "http://127.0.0.1:3100";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 20_000 },
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: [
    {
      command: "node tests/e2e/mock-api.mjs",
      url: "http://127.0.0.1:5051/healthz",
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
    {
      command:
        "node node_modules/next/dist/bin/next dev --webpack --hostname 127.0.0.1 --port 3100",
      url: baseURL,
      env: {
        BACKEND_URL: "http://127.0.0.1:5051",
        NEXT_PUBLIC_SITE_URL: baseURL,
        NEXT_PUBLIC_STRIPE_PUBLIC_KEY: "pk_test_e2e_placeholder",
      },
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
