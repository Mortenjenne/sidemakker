import { cookies } from "next/headers";
import { isWaiting, TYPED_EMAIL } from "../../../server/teacher";
import { plainHtml } from "../../_lib/plain-html";
import { FROM_THE_DOOR } from "../_lib/addresses";
import { PROBLEMS } from "../_lib/login-answer";
import { LoginPage } from "./_components/login-page";

/**
 * A route instead of a page, because the login needs no script, and Next.js takes three times as long
 * to make a page. The door's own status is replaced by this one, so it has to be given here.
 */
export async function GET({ headers }: Request) {
  const told = new URLSearchParams(headers.get(FROM_THE_DOOR) ?? "");
  const problem = PROBLEMS.find((known) => known === told.get("problem"));
  const page = (
    <LoginPage
      needsCode={isWaiting(headers)}
      email={(await cookies()).get(TYPED_EMAIL)?.value ?? ""}
      to={told.get("to") ?? undefined}
      problem={problem}
    />
  );
  return plainHtml(page, problem === "failed" ? 503 : 401);
}
