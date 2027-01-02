import { callerOf } from "./caller";
import { database, inTime } from "./database";
import { type CodeProblem, confirmDevice, MINUTES_TO_CONFIRM } from "./confirm";
import { LONGEST_EMAIL } from "./email";
import {
  findLogin,
  findTeacher,
  logIn,
  type Login,
  type LoginProblem,
  logOut,
  type TeacherId,
  type Typed,
} from "./login";
import { logFailure } from "./log";

/** As long as a browser keeps a cookie at most. The database decides when a device is forgotten. */
const LONG = 400 * 24 * 60 * 60;

/** What a device can have: a login, being known by a code, and waiting for that code to be typed. */
type Cookie = "" | "-known" | "-waiting";

/**
 * The name begins with "__Host-", so the browser only takes the cookie from this very address, and
 * not from another app on the same domain. That needs HTTPS. Without it the app must be told in its
 * settings, so a mistake in the web server in front can't make the cookie less safe.
 */
function cookieFor(headers: Headers, cookie: Cookie = "") {
  const isPlain = process.env.ALLOW_HTTP === "yes" && headers.get("x-forwarded-proto") === "http";
  const rules = "HttpOnly; SameSite=Lax";
  return isPlain
    ? { name: `sidemakker${cookie}`, rules }
    : { name: `__Host-sidemakker${cookie}`, rules: `${rules}; Secure` };
}

function give(headers: Headers, cookie: Cookie, value: string, age: number): string {
  const { name, rules } = cookieFor(headers, cookie);
  return `${name}=${value}; Max-Age=${age}; Path=/; ${rules}`;
}

function keyIn(headers: Headers, which: Cookie = ""): string | null {
  const start = `${cookieFor(headers, which).name}=`;
  const cookies = headers.get("cookie")?.split("; ") ?? [];
  return cookies.find((cookie) => cookie.startsWith(start))?.slice(start.length) || null;
}

/**
 * The teacher who asks, or null. For everything that reads or changes a class, which also has to ask
 * for that teacher's own. The door isn't enough, because one day someone forgets it for a new
 * address. Fails if the database doesn't answer, and then nobody gets in.
 */
export async function teacherFrom(headers: Headers): Promise<TeacherId | null> {
  const key = keyIn(headers);
  return key === null ? null : inTime(findTeacher(database(), key));
}

/** The same teacher with their email, for the top of their own pages. */
export async function loginFrom(headers: Headers): Promise<Login | null> {
  const key = keyIn(headers);
  return key === null ? null : inTime(findLogin(database(), key));
}

/** Gives the cookies for this device, which is logged in or has to type a code. Or says why not. */
export async function letIn(
  headers: Headers,
  typed: Typed,
): Promise<{ cookies: string[] } | LoginProblem> {
  const device = keyIn(headers, "-known");
  const answer = await logIn(database(), typed, callerOf(headers), device);
  if (typeof answer === "string") return answer;
  if ("waiting" in answer) {
    return { cookies: [give(headers, "-waiting", answer.waiting, MINUTES_TO_CONFIRM * 60)] };
  }
  return { cookies: await cookiesOf(headers, answer.key, device!) };
}

/** The same for the code, after the right password. */
export async function letInWithCode(
  headers: Headers,
  code: string,
): Promise<{ cookies: string[] } | CodeProblem> {
  const waiting = keyIn(headers, "-waiting");
  if (waiting === null) return "late";
  const before = keyIn(headers, "-known");
  const answer = await inTime(confirmDevice(database(), waiting, code, before));
  if (typeof answer === "string") return answer;
  return { cookies: await cookiesOf(headers, answer.key, answer.device) };
}

async function cookiesOf(headers: Headers, key: string, device: string): Promise<string[]> {
  // The device gets a new key, so nobody needs the one it had. If this fails, that one is forgotten
  // after 30 days, and the teacher still gets in.
  await forget(headers).catch((error: unknown) => logFailure("Forgetting an old key", error));
  return [give(headers, "", key, LONG), give(headers, "-known", device, LONG), notWaiting(headers)];
}

/** Whether the password was right, and the code is what is missing. */
export const isWaiting = (headers: Headers): boolean => keyIn(headers, "-waiting") !== null;

/** Takes that cookie away, so the login page asks for the password again. */
export const notWaiting = (headers: Headers): string => give(headers, "-waiting", "", 0);

/** Forgets this device. Its key can't be used again, not even by someone who has copied it. */
export async function forget(headers: Headers): Promise<void> {
  const key = keyIn(headers);
  if (key !== null) await inTime(logOut(database(), key));
}

/** Takes the login away from the browser. The device is still known. */
export const noCookie = (headers: Headers): string => give(headers, "", "", 0);

/** Where the email is kept after a wrong try, so that only the password has to be typed again. */
export const TYPED_EMAIL = "sidemakker-typed";

/** The cookie that keeps the email for five minutes. An empty one takes it away again. */
export function typedEmail(headers: Headers, email: string): string {
  const value = encodeURIComponent(email.slice(0, LONGEST_EMAIL).toWellFormed());
  const age = email ? 300 : 0;
  return `${TYPED_EMAIL}=${value}; Max-Age=${age}; Path=/teacher; ${cookieFor(headers).rules}`;
}

/** Browsers always tell which site a form was sent from. Only our own may log anyone in or out. */
export function isFromHere(headers: Headers): boolean {
  const origin = headers.get("origin");
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  return origin !== null && URL.canParse(origin) && new URL(origin).host === host;
}
