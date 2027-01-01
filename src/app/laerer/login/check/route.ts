import * as v from "valibot";
import { logFailure } from "../../../../server/log";
import { LONGEST_EMAIL } from "../../../../server/email";
import { LONGEST_PASSWORD } from "../../../../server/password";
import { isFromHere, letIn, typedEmail } from "../../../../server/teacher";
import { type Problem, sendToTeacherPage } from "../../teacher-page";
import { ON_THE_WAY, readForm } from "../read-form";

const Form = v.object({
  email: v.optional(v.pipe(v.string(), v.maxLength(LONGEST_EMAIL)), ""),
  password: v.optional(v.pipe(v.string(), v.maxLength(LONGEST_PASSWORD)), ""),
  ...ON_THE_WAY,
});

/** What the login page sends first. On a new device, the page then asks for a code. */
export async function POST(request: Request) {
  const { headers } = request;
  if (!isFromHere(headers)) return new Response(null, { status: 403 });
  const form = await readForm(request, Form);
  if (!form) return sendToTeacherPage("", "wrong");
  const { email, password, klasse, fane } = form;
  const tryAgain = (problem: Problem) =>
    sendToTeacherPage(klasse, problem, [typedEmail(headers, email)], fane);

  if (!email.trim() || !password) return tryAgain("empty");
  try {
    const answer = await letIn(headers, { email, password });
    if (typeof answer === "string") return tryAgain(answer);
    return sendToTeacherPage(klasse, null, [...answer.cookies, typedEmail(headers, "")], fane);
  } catch (error) {
    logFailure("Logging in", error);
    return tryAgain("failed");
  }
}
