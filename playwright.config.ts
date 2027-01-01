import { defineConfig } from "@playwright/test";
import { LOGGED_IN, PHONE_PASSWORD, SHARED_ADDRESS } from "./e2e/teacher";
import { databaseServer } from "./scripts/fresh-database.mjs";

const port = 3210;

const databaseUrl = `${databaseServer}/sidemakker_e2e_test`;

export default defineConfig({
  testDir: "e2e",
  forbidOnly: Boolean(process.env.CI),
  fullyParallel: true,
  use: { baseURL: `http://localhost:${port}`, channel: "chrome" },
  projects: [
    { name: "setup", testMatch: "*.setup.ts" },
    {
      name: "phone",
      dependencies: ["setup"],
      use: {
        viewport: { width: 375, height: 667 },
        hasTouch: true,
        isMobile: true,
        storageState: LOGGED_IN,
      },
    },
    {
      name: "computer",
      dependencies: ["setup"],
      use: { viewport: { width: 1280, height: 800 }, storageState: LOGGED_IN },
    },
  ],
  webServer: {
    // Every run starts with a new database, so it also shows that an empty one can be set up.
    command: `node scripts/fresh-database.mjs sidemakker_e2e_test && pnpm start`,
    env: {
      PORT: String(port),
      ALLOW_HTTP: "yes",
      PHONE_PASSWORD,
      APP_ADDRESS: SHARED_ADDRESS,
      DATABASE_URL: databaseUrl,
      STUDENT_DATABASE_URL: databaseUrl.replace("//postgres@", "//sidemakker_student@"),
    },
    url: `http://localhost:${port}`,
  },
});
