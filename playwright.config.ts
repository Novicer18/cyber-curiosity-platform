import { defineConfig, devices } from "@playwright/test";

/**
 * E2E tests create, publish and delete real content, so they run ONLY against
 * a local Supabase stack. Build first with the same env:
 *
 *   export NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<local key>
 *   export E2E_ADMIN_EMAIL=... E2E_ADMIN_PASSWORD=...
 *   npm run build && npm run test:e2e
 */
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(supabaseUrl)) {
  throw new Error("E2E tests must target a local Supabase stack (NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321).");
}

const PORT = 3100;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testIgnore: /mobile\.spec/ },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /mobile\.spec/ },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 60_000,
    env: { NEXT_PUBLIC_SITE_URL: `http://localhost:${PORT}` },
  },
});
