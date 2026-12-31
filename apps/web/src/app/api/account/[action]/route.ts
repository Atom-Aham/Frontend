import { NextResponse, type NextRequest } from "next/server";
import { callAccount } from "@/lib/memory/service";
import { ACCESS_COOKIE, endSession, isFromThisSite } from "@/lib/memory/session";

/** What the account page may ask for, and where the memory service answers it. */
const ACTIONS: Record<string, { path: string; isRead?: boolean }> = {
  apps: { path: "apps", isRead: true },
  disconnect: { path: "apps/disconnect" },
  password: { path: "password" },
  delete: { path: "delete" },
};

const problem = (status: number, error: string, extra?: object) =>
  NextResponse.json({ error, ...extra }, { status });

/** Passes one account change on to the memory service, which checks the password. */
export async function POST(request: NextRequest, { params }: RouteContext<"/api/account/[action]">) {
  if (!isFromThisSite(request)) return problem(403, "That didn't come from this website.");
  const { action } = await params;
  const known = Object.hasOwn(ACTIONS, action) ? ACTIONS[action] : null;
  if (!known) return problem(404, "There is no such call.");
  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  if (!access) return problem(401, "Please sign in again.");

  const input: unknown = await request.json().catch(() => null);
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return problem(400, "Something in that didn't fit. Check it and try again.");
  }

  try {
    const reply = await callAccount(access, known.path, known.isRead ? undefined : input);
    if (!reply) {
      // `refused`: the service turned this token down, which a fresh one should never meet.
      const response = problem(401, "Please sign in again.", { refused: true });
      response.cookies.delete(ACCESS_COOKIE);
      return response;
    }
    // A service from before the account page doesn't know these calls.
    if (reply.status === 404) return problem(503, "This isn't available yet. Try again later.");
    const body = await reply.json();
    if (!reply.ok) {
      const message = typeof body?.error === "string" ? body.error : "That didn't work. Try again in a moment.";
      return problem(reply.status, message);
    }
    const response = NextResponse.json(body);
    if (action === "delete") endSession(response);
    return response;
  } catch (error) {
    // Never the input: it can hold a password.
    console.error(`[account] ${action} failed:`, error);
    return problem(502, "ATOM's memory isn't answering right now. Try again in a moment.");
  }
}
