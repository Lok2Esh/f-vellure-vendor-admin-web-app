import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  testMatch: "local-marketplace.pilot.ts",
  fullyParallel: false,
  use: { baseURL: "http://127.0.0.1:3001", channel: "chrome", headless: true, reducedMotion: "reduce" },
  reporter: "list",
});

