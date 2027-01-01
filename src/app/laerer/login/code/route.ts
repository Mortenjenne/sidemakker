import * as v from "valibot";
import { logFailure } from "../../../../server/log";
import { isFromHere, letInWithCode, notWaiting } from "../../../../server/teacher";
import { type Problem, sendToTeacherPage } from "../../teacher-page";
import { ON_THE_WAY, readForm } from "../read-form";

const Form = v.object({
  code: v.optional(v.string(), ""),
  again: v.optional(v.string()),
  ...ON_THE_WAY,
});

/** What the login page sends when it asks for the code from the teacher's phone. */
export async function POST(request: Request) {
  const { headers } = request;
  if (!isFromHere(headers)) return new Response(null, { status: 403 });
  const form = await readForm(request, Form);
  if (!form) return sendToTeacherPage("", "digits");
  const { klasse, fane } = form;
  const answerWith = (problem: Problem | null, cookies: string[] = []) =>
    sendToTeacherPage(klasse, problem, cookies, fane);

  if (form.again !== undefined) return answerWith(null, [notWaiting(headers)]);
  // Phones show it with a space in the middle.
  const code = form.code.replace(/\s/g, "");
  // It can't be right, so it isn't counted as a wrong one either.
  if (!/^\d{6}$/.test(code)) return answerWith("digits");
  try {
    const answer = await letInWithCode(headers, code);
    if (answer === "late") return answerWith(answer, [notWaiting(headers)]);
    if (typeof answer === "string") return answerWith(answer);
    return answerWith(null, answer.cookies);
  } catch (error) {
    logFailure("Checking a code", error);
    return answerWith("failed");
  }
}
