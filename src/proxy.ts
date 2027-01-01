import { NextResponse, type NextRequest } from "next/server";
import { logFailure } from "./server/log";
import { teacherFrom } from "./server/teacher";

/** The login page, and what its forms and the button for logging out send. */
const OPEN = new Set([
  "/laerer/login",
  "/laerer/login/check",
  "/laerer/login/code",
  "/laerer/logout",
]);

/** Stands at the door of everything that is the teacher's, and shows the login page instead. */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (OPEN.has(pathname)) return NextResponse.next();
  const teacher = await teacherFrom(request.headers).catch((error: unknown) => {
    logFailure("Checking the login", error);
    return "failed" as const;
  });
  if (typeof teacher === "number") return NextResponse.next();

  const status = teacher === "failed" ? 503 : 401;
  const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new NextResponse(null, { status, headers });
  }
  const login = request.nextUrl.clone();
  login.pathname = "/laerer/login";
  if (teacher === "failed") login.searchParams.set("problem", "failed");
  return NextResponse.rewrite(login, { status, headers });
}

export const config = { matcher: ["/laerer/:path*"] };
