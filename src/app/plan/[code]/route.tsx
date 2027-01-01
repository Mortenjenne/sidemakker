import { logFailure } from "../../../server/log";
import { findPublishedPlan, type PublishedPlan } from "../../../server/published-plan";
import { drawer, htmlAnswer, plainHtml } from "../../_lib/plain-html";
import { Recent } from "../../_lib/recent";
import { MessagePage, StudentPage } from "./_components/student-page";

/** A whole class opens the same plan at once. The database is still asked every time. */
let pages: Recent | undefined;
async function pageFor(plan: PublishedPlan): Promise<string> {
  const draw = await drawer();
  pages ??= new Recent((text) => draw(<StudentPage plan={JSON.parse(text) as PublishedPlan} />));
  return pages.get(JSON.stringify(plan));
}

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
  return htmlAnswer(await pageFor(plan));
}
