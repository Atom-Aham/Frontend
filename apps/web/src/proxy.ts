import { NextResponse, type NextRequest } from "next/server";
import { isSignedIn } from "@/lib/memory/session";
import { safeNextPath } from "@/lib/next-path";

/**
 * Runs before the sign-in page or the dashboard opens. Sends visitors to sign
 * in, and signed-in people past it. The landing page is open to everyone.
 *
 * This is only a signpost. The memory service checks who is asking on every call.
 */
export function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;

  if (pathname === "/sign-in") {
    if (!isSignedIn(request)) return NextResponse.next();
    return NextResponse.redirect(new URL(safeNextPath(searchParams.get("next")), request.url));
  }
  if (isSignedIn(request)) return NextResponse.next();

  // Come back to this page after signing in.
  const signIn = new URL("/sign-in", request.url);
  signIn.searchParams.set("next", pathname + search);
  return NextResponse.redirect(signIn);
}

export const config = { matcher: ["/memory/:path*", "/sign-in"] };
