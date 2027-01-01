import { logFailure } from "../../../server/log";
import { findPublishedPlan } from "../../../server/published-plan";
import { plainHtml } from "../../_lib/plain-html";
import { MessagePage, StudentPage } from "./_components/student-page";

/** A route instead of a page, because Next.js adds JavaScript to every page. */
export async function GET(request: Request, { params }: RouteContext<"/plan/[code]">) {
  const { code } = await params;
  const plan = await findPublishedPlan(code, request.headers).catch((error: unknown) => {
    logFailure("Finding a plan", error);
    return "failed" as const;
  });
  if (plan === null) return plainHtml(<MessagePage about="none" />, 404);
  if (plan === "busy") return plainHtml(<MessagePage about="busy" />, 429);
  if (plan === "failed") return plainHtml(<MessagePage about="failed" />, 503);
  return plainHtml(<StudentPage plan={plan} />);
}
