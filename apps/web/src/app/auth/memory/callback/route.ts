import { NextResponse, type NextRequest } from "next/server";
import { exchangeCode } from "@/lib/memory/service";
import { readSigningIn, saveSession, SIGN_IN_COOKIE } from "@/lib/memory/session";
import { safeNextPath } from "@/lib/next-path";

/** The memory service sends people back here with a code, which becomes their session. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const started = readSigningIn(request);
  const code = searchParams.get("code");

  let problem = "expired";
  if (started && code && searchParams.get("state") === started.state) {
    try {
      const tokens = await exchangeCode(request, {
        clientId: started.clientId,
        code,
        verifier: started.verifier,
        callback: new URL("/auth/memory/callback", request.url).href,
      });
      const response = NextResponse.redirect(new URL(safeNextPath(started.next), request.url));
      saveSession(request, response, started.clientId, tokens);
      response.cookies.delete(SIGN_IN_COOKIE);
      return response;
    } catch (error) {
      console.error("[memory] sign-in didn't finish:", error);
      problem = "service";
    }
  }

  const signIn = new URL("/sign-in", request.url);
  signIn.searchParams.set("problem", problem);
  if (started) signIn.searchParams.set("next", safeNextPath(started.next));
  const response = NextResponse.redirect(signIn);
  response.cookies.delete(SIGN_IN_COOKIE);
  return response;
}
