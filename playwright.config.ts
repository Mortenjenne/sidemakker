import { defineConfig } from "@playwright/test";

const port = 3210;

export default defineConfig({
  testDir: "e2e",
  forbidOnly: Boolean(process.env.CI),
  fullyParallel: true,
  use: { baseURL: `http://localhost:${port}`, channel: "chrome" },
  projects: [
    {
      name: "phone",
      use: { viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true },
    },
    { name: "computer", use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: `pnpm start --port ${port}`,
    url: `http://localhost:${port}`,
  },
});
