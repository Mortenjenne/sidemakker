import { defineConfig } from "vitest/config";

/** Tests against a real Postgres. Each file gets a database of its own. */
export default defineConfig({
  test: {
    include: ["src/**/*.db.ts", "db/**/*.db.ts", "scripts/**/*.db.ts"],
    hookTimeout: 20_000,
    env: { PHONE_PASSWORD: "only for tests, and long enough to be used" },
  },
});
