import { NextResponse, type NextRequest } from "next/server";
import { revokeToken } from "@/lib/memory/service";
import { ACCESS_COOKIE, endSession, isFromThisSite, readRefresh } from "@/lib/memory/session";

/** Ends this browser's session, here and at the memory service. AI apps stay connected. */
export async function POST(request: NextRequest) {
  if (!isFromThisSite(request)) return new NextResponse(null, { status: 403 });
  const saved = readRefresh(request);
  if (saved) {
    const access = request.cookies.get(ACCESS_COOKIE)?.value;
    await Promise.allSettled(
      [saved.refresh, access].map((token) => token && revokeToken(request, saved.clientId, token)),
    );
  }
  const response = new NextResponse(null, { status: 204 });
  endSession(response);
  return response;
}
