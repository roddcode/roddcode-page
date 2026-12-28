import { defineConfig } from "@playwright/test";

// Reads the build in dist/, so run `pnpm verify` first.
export default defineConfig({
  testDir: "tests/browser",
  fullyParallel: true,
  reporter: "list",
  use: { baseURL: "http://localhost:4399", channel: "chrome" },
  webServer: {
    command: "pnpm exec astro preview --port 4399",
    url: "http://localhost:4399",
    reuseExistingServer: true,
  },
});
