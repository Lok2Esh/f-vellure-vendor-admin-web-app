import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir:"./tests", testMatch:"catalogue-admin.pilot.ts", fullyParallel:false, timeout:60000,
  use:{baseURL:"http://127.0.0.1:3001",channel:"chrome",headless:true,reducedMotion:"reduce"}, reporter:"list",
});
