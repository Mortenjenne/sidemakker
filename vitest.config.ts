import { defineConfig } from "vitest/config";

export default defineConfig({
  // Thousands of random classes take a few seconds, and much longer on a busy computer.
  test: { include: ["src/**/*.test.ts"], testTimeout: 30_000 },
});
