/**
 * MOCK: POST /api/conversations/:id/messages with { text }.
 * Answers with ATOM's reply as plain text, sent a word at a time.
 * Person 2's engine will take over this address with the same request shape.
 */
import { z } from "zod";
import { getConversation } from "@/mocks";
import { streamReply } from "@/mocks/engine";

const requestBody = z.object({ text: z.string().trim().min(1).max(10_000) });

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/conversations/[id]/messages">,
) {
  const { id } = await params;
  if (!getConversation(id)) {
    return Response.json({ error: "Conversation not found" }, { status: 404 });
  }

  const body = requestBody.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return Response.json(
      { error: "Send { text } with 1 to 10,000 characters" },
      { status: 400 },
    );
  }

  return new Response(streamReply(id, body.data.text), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
