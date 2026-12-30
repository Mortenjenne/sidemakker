import { readClassCode } from "../../../server/class-code";
import { findPublishedPlan } from "../../../server/published-plan";
import { plainHtml } from "../../plain-html";
import { NoPlanPage, StudentPage } from "./student-page";

/** A route instead of a page, because Next.js adds JavaScript to every page. */
export async function GET(_request: Request, { params }: RouteContext<"/plan/[code]">) {
  const plan = findPublishedPlan(readClassCode((await params).code));
  return plan ? plainHtml(<StudentPage plan={plan} />) : plainHtml(<NoPlanPage />, 404);
}
