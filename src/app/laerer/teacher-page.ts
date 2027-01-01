/** Why the teacher isn't logged in yet, as it stands in the address. */
export const PROBLEMS = ["empty", "wrong", "busy", "failed"] as const;
export type Problem = (typeof PROBLEMS)[number];

/** The number of a class in an address. Longer ones than this don't fit in the database. */
export const isClassNumber = (text: unknown): text is string =>
  typeof text === "string" && /^\d{1,9}$/.test(text);

/** Sends the browser on to the teacher's page. Whoever isn't logged in gets the login page there. */
export function teacherPage(
  chosen: string | null,
  problem: Problem | null,
  cookies: string[] = [],
): Response {
  const search = new URLSearchParams();
  if (isClassNumber(chosen)) search.set("klasse", chosen);
  if (problem) search.set("problem", problem);
  const address = search.size > 0 ? `/laerer?${search}` : "/laerer";
  const headers = new Headers({ Location: address, "Cache-Control": "no-store" });
  for (const cookie of cookies) headers.append("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers });
}
