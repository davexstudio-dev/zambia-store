import { defineConfig, devices } from "@playwright/test"

export default defineConfig({
  testDir: "./e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  timeout: 90_000,
  expect: { timeout: 30_000 },
  reporter: "list",
  use: { baseURL: "http://127.0.0.1:3102", trace: "retain-on-failure" },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `${JSON.stringify(process.execPath)} node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3102`,
    url: "http://127.0.0.1:3102",
    reuseExistingServer: false,
    // The journeys stand for a reverse proxy: each visitor announces itself with x-real-ip.
    env: { TRUSTED_PROXY: "1" },
    timeout: 120_000,
  },
})
