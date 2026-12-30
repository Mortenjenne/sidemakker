import { defineConfig } from "@playwright/test";
import { databaseServer } from "./scripts/fresh-database.mjs";

const port = 3210;

const databaseUrl = `${databaseServer}/sidemakker_e2e_test`;

const teacherPassword = "kun til test, aldrig andet";
const httpCredentials = { username: "lærer", password: teacherPassword };

export default defineConfig({
  testDir: "e2e",
  forbidOnly: Boolean(process.env.CI),
  fullyParallel: true,
  use: { baseURL: `http://localhost:${port}`, channel: "chrome", httpCredentials },
  projects: [
    {
      name: "phone",
      use: { viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true },
    },
    { name: "computer", use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    // Every run starts with a new database, so it also shows that an empty one can be set up.
    command: `node scripts/fresh-database.mjs sidemakker_e2e_test && pnpm start`,
    env: {
      PORT: String(port),
      TEACHER_PASSWORD: teacherPassword,
      DATABASE_URL: databaseUrl,
      STUDENT_DATABASE_URL: databaseUrl.replace("//postgres@", "//sidemakker_student@"),
    },
    url: `http://localhost:${port}`,
  },
});
