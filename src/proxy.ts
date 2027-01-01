import { NextResponse, type NextRequest } from "next/server";
import {
  CHECK_CODE,
  CHECK_PASSWORD,
  FROM_THE_DOOR,
  LOGIN,
  LOGOUT,
  newAddressFor,
  OLD_TEACHER,
} from "./app/teacher/_lib/addresses";
import { logFailure } from "./server/log";
import { teacherFrom } from "./server/teacher";

/** The login page, and what its forms and the button for logging out send. */
const OPEN = new Set([LOGIN, CHECK_PASSWORD, CHECK_CODE, LOGOUT]);

/** Stands at the door of everything that is the teacher's, and shows the login page instead. */
export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  if (OPEN.has(pathname)) return NextResponse.next();
  const teacher = await teacherFrom(request.headers).catch((error: unknown) => {
    logFailure("Checking the login", error);
    return "failed" as const;
  });
  const isRead = request.method === "GET" || request.method === "HEAD";
  const page = pathname === OLD_TEACHER ? newAddressFor(searchParams) : pathname;
  if (typeof teacher === "number") {
    if (page === pathname || !isRead) return NextResponse.next();
    const now = request.nextUrl.clone();
    now.pathname = page;
    now.search = "";
    return NextResponse.redirect(now);
  }

  const status = teacher === "failed" ? 503 : 401;
  const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };
  if (!isRead) return new NextResponse(null, { status, headers });
  const login = request.nextUrl.clone();
  login.pathname = LOGIN;
  login.search = "";
  const problem = teacher === "failed" ? "failed" : searchParams.get("problem");
  // The page that was asked for, so the login can lead on to it. In a header, because Next.js shows a
  // route the address that the browser asked for, and not this one.
  const forLogin = new Headers(request.headers);
  forLogin.set(
    FROM_THE_DOOR,
    new URLSearchParams({ to: page, ...(problem && { problem }) }).toString(),
  );
  return NextResponse.rewrite(login, { status, headers, request: { headers: forLogin } });
}

// Next.js reads this without running it, so the addresses have to be written out.
export const config = { matcher: ["/teacher/:path*", "/laerer/:path*"] };
