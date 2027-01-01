import { spawnSync } from "node:child_process";
import { TOTP } from "otpauth";
import { databaseServer } from "../scripts/fresh-database.mjs";
import { expect, type Page } from "./test";

/** Only ever used in the database that the browser tests make for themselves. */
export const EMAIL = "laerer@example.com";
export const PASSWORD = "kun til test, aldrig andet: æøå";

/**
 * Where the app is told that it can be found. The tests open it as "localhost", so a link that was
 * made from the request instead of the setting would be noticed.
 */
export const SHARED_ADDRESS = "http://127.0.0.1:3210";

/** Another teacher, who has no classes. */
export const COLLEAGUE = "kollega@example.com";

/** Another teacher, with one class of their own. */
export const TEACHER_WITH_CLASS = "holdlaerer@example.com";
export const THEIR_CLASS = "Røn";

/** Where the setup keeps the cookies of a teacher who is logged in. */
export const LOGGED_IN = "test-results/logged-in.json";
/**
 * And those of a device that all three have confirmed with a code, where nobody is logged in. There is
 * one for each size, because the app checks one password at a time from each.
 */
export const knownDevice = (size: string) => `test-results/known-${size}.json`;

/** The password behind the keys in the phones, also in the app that is tested. */
export const PHONE_PASSWORD = "only for the browser tests, and nowhere else";
/** The key in every made-up teacher's phone. */
const PHONE = "MADEUPMADEUPMADEUPMADEUPMADEUPMA";

/** What the phone shows, now or so many half minutes from now. */
export const phoneCode = (later = 0) =>
  TOTP.generate({ secret: PHONE, timestamp: Date.now() + later * 30_000 });

/** Makes an account with a phone, or connects the phone anew, with the same command as on a server. */
export function makeTeacher(email: string): void {
  const { status } = spawnSync(process.execPath, ["scripts/teacher.mjs"], {
    input: `${email}\n${PASSWORD}\n${PHONE}\n`,
    env: {
      ...process.env,
      DATABASE_URL: `${databaseServer}/sidemakker_e2e_test`,
      PHONE_PASSWORD,
    },
  });
  expect(status).toBe(0);
}

export async function givePassword(page: Page, email: string): Promise<void> {
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Adgangskode").fill(PASSWORD);
  await page.getByRole("button", { name: "Log ind" }).click();
}

export const codeBox = (page: Page) => page.getByLabel("Kode fra din telefon");
