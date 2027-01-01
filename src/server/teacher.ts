import { callerOf } from "./caller";
import { database, inTime } from "./database";
import { isLoggedIn, logIn, logOut, type Typed } from "./login";

/** As long as a browser keeps a cookie at most. The database decides when a device is forgotten. */
const LONG = 400 * 24 * 60 * 60;

/**
 * Over HTTPS the name begins with "__Host-". Then the browser only takes the cookie from this very
 * address, and not from another app on the same domain. Only your own computer is without HTTPS.
 */
function cookieFor(headers: Headers) {
  const isPlain = headers.get("x-forwarded-proto") === "http";
  return isPlain
    ? { name: "sidemakker", rules: "Path=/; HttpOnly; SameSite=Lax" }
    : { name: "__Host-sidemakker", rules: "Path=/; HttpOnly; SameSite=Lax; Secure" };
}

function keyIn(headers: Headers): string | null {
  const start = `${cookieFor(headers).name}=`;
  const cookies = headers.get("cookie")?.split("; ") ?? [];
  return cookies.find((cookie) => cookie.startsWith(start))?.slice(start.length) || null;
}

/**
 * For everything that reads or changes a class. The door isn't enough, because one day someone
 * forgets it for a new address. Fails if the database doesn't answer, and then nobody gets in.
 */
export async function isTeacher(headers: Headers): Promise<boolean> {
  const key = keyIn(headers);
  return key !== null && inTime(isLoggedIn(database(), key));
}

/** Gives the cookie for this device, or says why not. */
export async function letIn(
  headers: Headers,
  typed: Typed,
): Promise<{ cookie: string } | "wrong" | "busy"> {
  const key = await logIn(database(), typed, callerOf(headers));
  if (key === "busy") return "busy";
  if (key === null) return "wrong";
  const { name, rules } = cookieFor(headers);
  return { cookie: `${name}=${key}; Max-Age=${LONG}; ${rules}` };
}

/** Forgets this device. Its key can't be used again, not even by someone who has copied it. */
export async function forget(headers: Headers): Promise<void> {
  const key = keyIn(headers);
  if (key !== null) await inTime(logOut(database(), key));
}

/** The cookie that takes the other one away. */
export function noCookie(headers: Headers): string {
  const { name, rules } = cookieFor(headers);
  return `${name}=; Max-Age=0; ${rules}`;
}

/** Where the email is kept after a wrong try, so that only the password has to be typed again. */
export const TYPED_EMAIL = "sidemakker-typed";

/** The cookie that keeps the email for five minutes, or takes it away again if it is empty. */
export function typedEmail(headers: Headers, email: string): string {
  const age = email ? 300 : 0;
  const { rules } = cookieFor(headers);
  const value = encodeURIComponent(email.slice(0, 254).toWellFormed());
  return `${TYPED_EMAIL}=${value}; Max-Age=${age}; ${rules.replace("Path=/;", "Path=/laerer;")}`;
}

/** Browsers always tell which site a form was sent from. Only our own may log anyone in or out. */
export function isFromHere(headers: Headers): boolean {
  const origin = headers.get("origin");
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  return origin !== null && URL.canParse(origin) && new URL(origin).host === host;
}
