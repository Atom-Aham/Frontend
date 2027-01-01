import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/next-path";
import { randomSecret, startSignIn } from "@/lib/memory/service";
import { CLIENT_COOKIE, saveSigningIn } from "@/lib/memory/session";
import { callbackUrl, siteUrl } from "@/lib/memory/settings";

/** Sends the visitor to the memory service, where they sign in or create an account. */
export async function GET(request: NextRequest) {
  const next = safeNextPath(request.nextUrl.searchParams.get("next"));
  const callback = callbackUrl(request.url);
  try {
    const state = randomSecret();
    const verifier = randomSecret();
    const saved = request.cookies.get(CLIENT_COOKIE)?.value;
    const { clientId, address } = await startSignIn(request, saved, callback, state, verifier);
    const response = NextResponse.redirect(address);
    saveSigningIn(request, response, { clientId, state, verifier, next });
    return response;
  } catch (error) {
    console.error("[memory] sign-in didn't start:", error);
    const signIn = siteUrl("/sign-in", request.url);
    signIn.searchParams.set("problem", "service");
    signIn.searchParams.set("next", next);
    return NextResponse.redirect(signIn);
  }
}
