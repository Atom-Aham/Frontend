import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/next-path";
import { randomSecret, registerWebsite, signInAddress } from "@/lib/memory/service";
import { saveSigningIn } from "@/lib/memory/session";

/** Sends the visitor to the memory service, where they sign in or create an account. */
export async function GET(request: NextRequest) {
  const next = safeNextPath(request.nextUrl.searchParams.get("next"));
  const callback = new URL("/auth/memory/callback", request.url).href;
  try {
    const clientId = await registerWebsite(request, callback);
    const state = randomSecret();
    const verifier = randomSecret();
    const response = NextResponse.redirect(signInAddress(clientId, callback, state, verifier));
    saveSigningIn(request, response, { clientId, state, verifier, next });
    return response;
  } catch (error) {
    console.error("[memory] sign-in didn't start:", error);
    const signIn = new URL("/sign-in", request.url);
    signIn.searchParams.set("problem", "service");
    signIn.searchParams.set("next", next);
    return NextResponse.redirect(signIn);
  }
}
