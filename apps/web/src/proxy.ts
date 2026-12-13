import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { safeNextPath } from "@/lib/supabase/next-path";
import { supabaseSettings } from "@/lib/supabase/settings";

/**
 * Runs before a conversation or the sign-in page opens. Keeps the user signed
 * in, sends everyone else to sign in, and sends signed-in users past the
 * sign-in page. Does nothing while sign-in is pretend.
 *
 * This is only a signpost. The engine and the database have to check who is
 * asking as well.
 */
export async function proxy(request: NextRequest) {
  if (!supabaseSettings) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(supabaseSettings.url, supabaseSettings.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      // A renewed session has to reach both this page and the browser.
      setAll(cookies, headers) {
        for (const { name, value } of cookies) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookies) response.cookies.set(name, value, options);
        for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const isSignedIn = !!data?.claims;
  const { pathname, search, searchParams } = request.nextUrl;

  if (pathname === "/sign-in") {
    if (!isSignedIn) return response;
    return NextResponse.redirect(new URL(safeNextPath(searchParams.get("next")), request.url));
  }
  if (isSignedIn) return response;

  // Come back to this page after signing in.
  const signIn = new URL("/sign-in", request.url);
  signIn.searchParams.set("next", pathname + search);
  return NextResponse.redirect(signIn);
}

export const config = { matcher: ["/c/:path*", "/sign-in"] };
