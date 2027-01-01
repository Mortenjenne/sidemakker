import { logFailure } from "../../../../server/log";
import { isFromHere, letIn, typedEmail } from "../../../../server/teacher";
import { type Problem, teacherPage } from "../../teacher-page";

/** Far more than an email, a password and a class. */
const MOST_BYTES = 12_000;

/** What the form on the login page sends. */
export async function POST(request: Request) {
  const { headers } = request;
  if (!isFromHere(headers)) return new Response(null, { status: 403 });
  const form = await readForm(request);
  if (!form) return teacherPage(null, "wrong");
  const email = form.get("email") ?? "";
  const password = form.get("password") ?? "";
  const tryAgain = (problem: Problem) =>
    teacherPage(form.get("klasse"), problem, [typedEmail(headers, email)]);

  if (!email.trim() || !password) return tryAgain("empty");
  try {
    const answer = await letIn(headers, { email, password });
    if (typeof answer === "string") return tryAgain(answer);
    return teacherPage(form.get("klasse"), null, [answer.cookie, typedEmail(headers, "")]);
  } catch (error) {
    logFailure("Logging in", error);
    return tryAgain("failed");
  }
}

/** Anyone can send anything, so what is too large is never read. */
async function readForm(request: Request): Promise<URLSearchParams | null> {
  const size = Number(request.headers.get("content-length") ?? Infinity);
  return size <= MOST_BYTES ? new URLSearchParams(await request.text()) : null;
}
