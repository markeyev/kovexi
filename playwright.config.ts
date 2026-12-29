import { defineConfig, devices } from "@playwright/test";

const externalBaseUrl = process.env.BASE_URL;
const baseURL = externalBaseUrl ?? "http://127.0.0.1:3100";

if (!externalBaseUrl) {
  const bypass = "127.0.0.1,localhost";
  process.env.NO_PROXY = process.env.NO_PROXY
    ? `${process.env.NO_PROXY},${bypass}`
    : bypass;
  process.env.no_proxy = process.env.NO_PROXY;
}

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: "list",
  timeout: 60_000,
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: externalBaseUrl
    ? undefined
    : {
        command: "npx next start -p 3100 -H 127.0.0.1",
        url: "http://127.0.0.1:3100/api/health",
        reuseExistingServer: false,
        timeout: 120_000,
      },
});
