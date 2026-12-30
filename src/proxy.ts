import { NextResponse, type NextRequest } from "next/server";
import { teacherEntry } from "./server/teacher";

/** Stands at the door of the teacher's page and asks for the password. */
export async function proxy(request: NextRequest) {
  const entry = await teacherEntry(request.headers);
  if (entry === "yes") return NextResponse.next();
  const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };
  if (entry === "busy")
    return new NextResponse("Vent lidt, og prøv igen.", { status: 429, headers });
  if (entry === "closed") {
    return new NextResponse("Lærerens side er lukket.", { status: 503, headers });
  }
  return new NextResponse("Her skal du bruge lærerens adgangskode.", {
    status: 401,
    headers: { ...headers, "WWW-Authenticate": 'Basic realm="Sidemakker", charset="UTF-8"' },
  });
}

export const config = { matcher: ["/laerer/:path*"] };
