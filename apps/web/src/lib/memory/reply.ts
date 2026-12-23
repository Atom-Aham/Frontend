/** What came back from one call to the memory service. */
export type ToolReply = { ok: true; data: unknown } | { ok: false; error: string };

/**
 * Reads the service's answer. It speaks MCP (JSON-RPC), as plain JSON or as an
 * event stream, and puts the result as JSON text inside the first content item.
 */
export function readToolReply(body: string, contentType: string): ToolReply {
  const unreadable: ToolReply = { ok: false, error: "ATOM's memory sent an answer we couldn't read." };
  let message: { result?: unknown; error?: { message?: unknown } } | undefined;
  try {
    if (contentType.includes("text/event-stream")) {
      message = body
        .split(/\r?\n\r?\n/)
        .map((event) =>
          event
            .split(/\r?\n/)
            .filter((line) => line.startsWith("data:"))
            .map((line) => line.slice(5).trimStart())
            .join("\n"),
        )
        .filter(Boolean)
        .map((data) => JSON.parse(data))
        .find((item) => item.result || item.error);
    } else {
      message = JSON.parse(body);
    }
  } catch {
    return unreadable;
  }
  if (!message) return unreadable;
  if (message.error) return { ok: false, error: plainError(message.error.message) };

  const result = message.result as { isError?: boolean; content?: { text?: unknown }[] } | undefined;
  const text = result?.content?.[0]?.text;
  if (typeof text !== "string") return unreadable;
  if (result?.isError) return { ok: false, error: plainError(text) };
  try {
    return { ok: true, data: JSON.parse(text) };
  } catch {
    return unreadable;
  }
}

/** The service's own messages are short sentences. Anything else is too technical to show. */
function plainError(text: unknown): string {
  return typeof text === "string" && text.length <= 300 && !/[{}[\]]|validation/i.test(text)
    ? text
    : "Something in that didn't fit. Check it and try again.";
}
