import type { NextRequest, NextResponse } from "next/server";
import type { Tokens } from "./service";
import { siteUrl } from "./settings";

/**
 * The signed-in session, in cookies that scripts on the page can't read.
 * `ACCESS` disappears a minute before the token runs out, so while it is there it works.
 */
export const ACCESS_COOKIE = "atom-access";
/** "<client id>~<refresh token>". A refresh token only works with the client it was made for. */
export const REFRESH_COOKIE = "atom-refresh";
/** This browser's client at the memory service. It is not secret, and stays after signing out. */
export const CLIENT_COOKIE = "atom-client";
/** Keeps a sign-in together between leaving for the service and coming back. */
export const SIGN_IN_COOKIE = "atom-signing-in";

const MONTH = 60 * 60 * 24 * 30;
const YEAR = 60 * 60 * 24 * 365;

const options = (request: NextRequest, maxAge: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: siteUrl("/", request.url).protocol === "https:",
  path: "/",
  maxAge,
});

export function saveSession(request: NextRequest, response: NextResponse, clientId: string, tokens: Tokens) {
  response.cookies.set(ACCESS_COOKIE, tokens.access, options(request, Math.max(tokens.expiresIn - 60, 1)));
  response.cookies.set(REFRESH_COOKIE, `${clientId}~${tokens.refresh}`, options(request, MONTH));
}

export function endSession(response: NextResponse) {
  response.cookies.delete(ACCESS_COOKIE);
  response.cookies.delete(REFRESH_COOKIE);
}

export function readRefresh(request: NextRequest): { clientId: string; refresh: string } | null {
  const value = request.cookies.get(REFRESH_COOKIE)?.value;
  const split = value?.indexOf("~") ?? -1;
  return value && split > 0 ? { clientId: value.slice(0, split), refresh: value.slice(split + 1) } : null;
}

export const isSignedIn = (request: NextRequest) =>
  request.cookies.has(ACCESS_COOKIE) || request.cookies.has(REFRESH_COOKIE);

export type SigningIn = { clientId: string; state: string; verifier: string; next: string };

export function saveSigningIn(request: NextRequest, response: NextResponse, value: SigningIn) {
  response.cookies.set(CLIENT_COOKIE, value.clientId, options(request, YEAR));
  response.cookies.set(SIGN_IN_COOKIE, JSON.stringify(value), options(request, 60 * 15));
}

export function readSigningIn(request: NextRequest): SigningIn | null {
  try {
    const value = JSON.parse(request.cookies.get(SIGN_IN_COOKIE)?.value ?? "null");
    const isWhole = ["clientId", "state", "verifier", "next"].every((key) => typeof value?.[key] === "string");
    return isWhole ? value : null;
  } catch {
    return null;
  }
}

/** Changes only count when they come from this website's own pages. */
export function isFromThisSite(request: NextRequest): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  return request.headers.get("origin") === siteUrl("/", request.url).origin;
}
