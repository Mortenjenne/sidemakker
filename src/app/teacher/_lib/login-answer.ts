import { isTeacherPage, TEACHER } from "./addresses";

/** Why the teacher isn't logged in yet, as it stands in the address. */
export const PROBLEMS = [
  "empty",
  "wrong",
  "busy",
  "failed",
  // About the code, and the phone that shows it.
  "phone",
  "digits",
  "code",
  "pause",
  "late",
] as const;
export type Problem = (typeof PROBLEMS)[number];

/**
 * Sends the browser on to the page that the teacher asked for. Whoever isn't logged in gets the login
 * page there.
 */
export function sendToTeacherPage(
  asked: string,
  problem: Problem | null,
  cookies: string[] = [],
): Response {
  const page = isTeacherPage(asked) ? asked : TEACHER;
  const headers = new Headers({
    Location: problem ? `${page}?problem=${problem}` : page,
    "Cache-Control": "no-store",
  });
  for (const cookie of cookies) headers.append("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers });
}
