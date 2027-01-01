import * as v from "valibot";
import { logFailure } from "../../../../server/log";
import { LONGEST_EMAIL } from "../../../../server/email";
import { LONGEST_PASSWORD } from "../../../../server/password";
import { isFromHere, letIn, typedEmail } from "../../../../server/teacher";
import { type Problem, sendToTeacherPage } from "../../teacher-page";

/** Far more than an email, a password and a class. */
const MOST_BYTES = 12_000;

const Form = v.object({
  email: v.optional(v.pipe(v.string(), v.maxLength(LONGEST_EMAIL)), ""),
  password: v.optional(v.pipe(v.string(), v.maxLength(LONGEST_PASSWORD)), ""),
  klasse: v.optional(v.string(), ""),
  fane: v.optional(v.string()),
});

/** What the form on the login page sends. */
export async function POST(request: Request) {
  const { headers } = request;
  if (!isFromHere(headers)) return new Response(null, { status: 403 });
  const form = await readForm(request);
  if (!form) return sendToTeacherPage("", "wrong");
  const { email, password, klasse, fane } = form;
  const tryAgain = (problem: Problem) =>
    sendToTeacherPage(klasse, problem, [typedEmail(headers, email)], fane);

  if (!email.trim() || !password) return tryAgain("empty");
  try {
    const answer = await letIn(headers, { email, password });
    if (typeof answer === "string") return tryAgain(answer);
    return sendToTeacherPage(klasse, null, [answer.cookie, typedEmail(headers, "")], fane);
  } catch (error) {
    logFailure("Logging in", error);
    return tryAgain("failed");
  }
}

/** Anyone can send anything, so what is too large is never read. */
async function readForm(request: Request): Promise<v.InferOutput<typeof Form> | null> {
  const size = Number(request.headers.get("content-length") ?? Infinity);
  if (!(size <= MOST_BYTES)) return null;
  const sent = Object.fromEntries(new URLSearchParams(await request.text()));
  const form = v.safeParse(Form, sent, { abortEarly: true });
  return form.success ? form.output : null;
}
