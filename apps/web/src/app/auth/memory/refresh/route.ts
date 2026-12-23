import { NextResponse, type NextRequest } from "next/server";
import { RefusedError, refreshTokens } from "@/lib/memory/service";
import { ACCESS_COOKIE, endSession, isFromThisSite, readRefresh, saveSession } from "@/lib/memory/session";

/**
 * Swaps the refresh token for new ones. It works once, so the browser makes
 * sure only one tab asks at a time (see `lib/memory/client.ts`).
 */
export async function POST(request: NextRequest) {
  if (!isFromThisSite(request)) return new NextResponse(null, { status: 403 });
  // Another tab was first.
  if (request.cookies.has(ACCESS_COOKIE)) return new NextResponse(null, { status: 204 });

  const saved = readRefresh(request);
  if (!saved) return new NextResponse(null, { status: 401 });
  try {
    const tokens = await refreshTokens(request, saved.clientId, saved.refresh);
    const response = new NextResponse(null, { status: 204 });
    saveSession(request, response, saved.clientId, tokens);
    return response;
  } catch (error) {
    // Only a clear no ends the session. The service being down doesn't.
    if (!(error instanceof RefusedError)) return new NextResponse(null, { status: 502 });
    const response = new NextResponse(null, { status: 401 });
    endSession(response);
    return response;
  }
}
