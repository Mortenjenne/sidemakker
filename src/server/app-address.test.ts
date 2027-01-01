import { afterEach, expect, test, vi } from "vitest";
import { appAddress } from "./app-address";

afterEach(() => vi.unstubAllEnvs());

test("the address is the one from the settings, without anything after the name", () => {
  for (const setting of [
    "https://app.test",
    "https://app.test/",
    " https://app.test/teacher?x=1 ",
  ]) {
    vi.stubEnv("APP_ADDRESS", setting);
    expect(appAddress()).toBe("https://app.test");
  }
  vi.stubEnv("APP_ADDRESS", "http://localhost:3000");
  expect(appAddress()).toBe("http://localhost:3000");
});

test("a setting that can't be an address is the same as none", () => {
  for (const setting of ["", "app.test", "localhost:3000", "javascript:alert(1)", "https://"]) {
    vi.stubEnv("APP_ADDRESS", setting);
    expect(appAddress(), setting).toBe(null);
  }
  vi.stubEnv("APP_ADDRESS", undefined);
  expect(appAddress()).toBe(null);
});
