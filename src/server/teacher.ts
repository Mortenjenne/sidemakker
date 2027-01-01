import { callerOf } from "./caller";
import { database, inTime } from "./database";
import { LONGEST_EMAIL } from "./email";
import { findTeacher, logIn, logOut, type TeacherId, type Typed } from "./login";
import { logFailure } from "./log";

/** As long as a browser keeps a cookie at most. The database decides when a device is forgotten. */
const LONG = 400 * 24 * 60 * 60;

/**
 * The name begins with "__Host-", so the browser only takes the cookie from this very address, and
 * not from another app on the same domain. That needs HTTPS. Without it the app must be told in its
 * settings, so a mistake in the web server in front can't make the cookie less safe.
 */
function cookieFor(headers: Headers) {
  const isPlain = process.env.ALLOW_HTTP === "yes" && headers.get("x-forwarded-proto") === "http";
  const rules = "HttpOnly; SameSite=Lax";
  return isPlain
    ? { name: "sidemakker", rules }
    : { name: "__Host-sidemakker", rules: `${rules}; Secure` };
}

function keyIn(headers: Headers): string | null {
  const start = `${cookieFor(headers).name}=`;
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

/** Gives the cookie for this device, or says why not. */
export async function letIn(
  headers: Headers,
  typed: Typed,
): Promise<{ cookie: string } | "wrong" | "busy"> {
  const answer = await logIn(database(), typed, callerOf(headers));
  if (typeof answer === "string") return answer;
  // The device gets a new key, so nobody needs the one it had. If this fails, that one is forgotten
  // after 30 days, and the teacher still gets in.
  await forget(headers).catch((error: unknown) => logFailure("Forgetting an old key", error));
  const { name, rules } = cookieFor(headers);
  return { cookie: `${name}=${answer.key}; Max-Age=${LONG}; Path=/; ${rules}` };
}

/** Forgets this device. Its key can't be used again, not even by someone who has copied it. */
export async function forget(headers: Headers): Promise<void> {
  const key = keyIn(headers);
  if (key !== null) await inTime(logOut(database(), key));
}

/** The cookie that takes the other one away. */
export function noCookie(headers: Headers): string {
  const { name, rules } = cookieFor(headers);
  return `${name}=; Max-Age=0; Path=/; ${rules}`;
}

/** Where the email is kept after a wrong try, so that only the password has to be typed again. */
export const TYPED_EMAIL = "sidemakker-typed";

/** The cookie that keeps the email for five minutes. An empty one takes it away again. */
export function typedEmail(headers: Headers, email: string): string {
  const value = encodeURIComponent(email.slice(0, LONGEST_EMAIL).toWellFormed());
  const age = email ? 300 : 0;
  return `${TYPED_EMAIL}=${value}; Max-Age=${age}; Path=/laerer; ${cookieFor(headers).rules}`;
}

/** Browsers always tell which site a form was sent from. Only our own may log anyone in or out. */
export function isFromHere(headers: Headers): boolean {
  const origin = headers.get("origin");
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  return origin !== null && URL.canParse(origin) && new URL(origin).host === host;
}
