import { NextResponse, type NextRequest } from "next/server";
import { callTool } from "@/lib/memory/service";
import { ACCESS_COOKIE, isFromThisSite } from "@/lib/memory/session";
import { isMemoryTool } from "@/lib/memory/types";

const problem = (status: number, error: string, extra?: object) =>
  NextResponse.json({ error, ...extra }, { status });

/** Passes one call on to the memory service with the visitor's own token, which checks the rest. */
export async function POST(request: NextRequest, { params }: RouteContext<"/api/memory/[tool]">) {
  if (!isFromThisSite(request)) return problem(403, "That didn't come from this website.");
  const { tool } = await params;
  if (!isMemoryTool(tool)) return problem(404, "There is no such call.");
  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  if (!access) return problem(401, "Please sign in again.");

  const input: unknown = await request.json().catch(() => null);
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return problem(400, "Something in that didn't fit. Check it and try again.");
  }

  try {
    const reply = await callTool(access, tool, input);
    if (!reply) {
      // `refused`: the service turned this token down, which a fresh one should never meet.
      const response = problem(401, "Please sign in again.", { refused: true });
      response.cookies.delete(ACCESS_COOKIE);
      return response;
    }
    return reply.ok ? NextResponse.json(reply.data) : problem(400, reply.error);
  } catch (error) {
    console.error(`[memory] ${tool} failed:`, error);
    return problem(502, "ATOM's memory isn't answering right now. Try again in a moment.");
  }
}
