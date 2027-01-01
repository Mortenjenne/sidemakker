import { logFailure } from "../../../server/log";
import { forget, isFromHere, noCookie } from "../../../server/teacher";
import { sendToTeacherPage } from "../_lib/login-answer";

/**
 * Logs this device out. It asks for no login, so pressing twice does no harm. If the database
 * doesn't answer, the key still leaves the device, and is forgotten after 30 days.
 */
export async function POST(request: Request) {
  if (!isFromHere(request.headers)) return new Response(null, { status: 403 });
  await forget(request.headers).catch((error: unknown) => logFailure("Logging out", error));
  return sendToTeacherPage("", null, [noCookie(request.headers)]);
}
