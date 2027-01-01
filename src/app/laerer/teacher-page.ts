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

/** The number of a class in an address. Longer ones than this don't fit in the database. */
export const isClassNumber = (text: unknown): text is string =>
  typeof text === "string" && /^\d{1,9}$/.test(text);

export const LAST_CLASS = "last-class";
export const SIDEBAR = "class-sidebar";
export const STUDENTS_TAB = "elever";
/** Where a new class is made. */
export const NEW_CLASS = "/laerer/ny";

export function classAddress(id: number, tab?: typeof STUDENTS_TAB) {
  return `/laerer?klasse=${id}${tab ? "&fane=" + tab : ""}`;
}

/** Sends the browser on to the teacher's page. Whoever isn't logged in gets the login page there. */
export function sendToTeacherPage(
  chosen: string,
  problem: Problem | null,
  cookies: string[] = [],
  tab?: string,
): Response {
  const search = new URLSearchParams();
  if (isClassNumber(chosen)) search.set("klasse", chosen);
  if (tab === STUDENTS_TAB) search.set("fane", tab);
  if (problem) search.set("problem", problem);
  const address = search.size > 0 ? `/laerer?${search}` : "/laerer";
  const headers = new Headers({ Location: address, "Cache-Control": "no-store" });
  for (const cookie of cookies) headers.append("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers });
}
