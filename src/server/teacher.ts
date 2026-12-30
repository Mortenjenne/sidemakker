import { createHash, timingSafeEqual } from "node:crypto";
import { callerOf } from "./caller";
import { GuessLimit } from "./guess-limit";

export type Entry = "yes" | "no" | "busy" | "closed";

/** Nobody types their own password wrong ten times in ten minutes. */
const limit = new GuessLimit({ free: 10, window: 600_000, pause: 100, line: 20, penalty: 3_000 });

const digest = (text: string) => createHash("sha256").update(text).digest();

/** The password that the browser sends along. The name it asks for doesn't matter. */
function passwordIn(headers: Headers): string | null {
  const [, sent] = /^Basic ([\w+/=]+)$/i.exec(headers.get("authorization") ?? "") ?? [];
  if (!sent) return null;
  const text = Buffer.from(sent, "base64").toString("utf8");
  const colon = text.indexOf(":");
  return colon === -1 ? null : text.slice(colon + 1);
}

/**
 * Stands in for a real login until there is one. Without a password in the settings the teacher's
 * page is closed, so forgetting it can never leave the door open.
 */
export async function teacherEntry(headers: Headers): Promise<Entry> {
  const right = process.env.TEACHER_PASSWORD;
  if (!right) return "closed";
  const sent = passwordIn(headers);
  // Asking to be let in without a password is how every visit begins, and is no guess.
  if (sent === null) return "no";
  const isRight = timingSafeEqual(digest(sent), digest(right));
  const answer = await limit.lookUp(callerOf(headers), async () => (isRight ? true : null));
  if (answer === "busy") return "busy";
  return answer ? "yes" : "no";
}

/**
 * For everything that reads or changes a class. A page's own door isn't enough, because what a
 * button on it does can be asked for through any address in the app.
 */
export async function isTeacher(headers: Headers): Promise<boolean> {
  return (await teacherEntry(headers)) === "yes";
}
