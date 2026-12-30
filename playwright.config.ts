import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

// Browser tests use demo credentials. Keep sign-in on the local app or its known deployment.
const target = new URL(
  process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000",
);
if (
  !["localhost", "127.0.0.1"].includes(target.hostname) &&
  target.origin !== "https://edmo-360.vercel.app"
) {
  throw new Error("Unknown demo host");
}
export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.pw.ts",
  workers: 1,
  retries: 0,
  timeout: 180_000,
  expect: { timeout: 25_000 },
  use: {
    baseURL: target.origin,
    channel: "chrome",
    viewport: { width: 1366, height: 768 },
    actionTimeout: 25_000,
    trace: "off",
  },
});
