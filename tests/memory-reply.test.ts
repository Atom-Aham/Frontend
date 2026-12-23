import { expect, test } from "bun:test";
import { readToolReply } from "../apps/web/src/lib/memory/reply";

const result = (text: string, isError = false) =>
  JSON.stringify({ jsonrpc: "2.0", id: 1, result: { isError, content: [{ type: "text", text }] } });

test("reads a plain JSON answer", () => {
  expect(readToolReply(result('{"notes":[]}'), "application/json")).toEqual({ ok: true, data: { notes: [] } });
});

test("reads an answer that comes as an event stream", () => {
  const body = `event: message\ndata: {"jsonrpc":"2.0","method":"ping"}\n\nevent: message\ndata: ${result('{"a":1}')}\n\n`;
  expect(readToolReply(body, "text/event-stream; charset=utf-8")).toEqual({ ok: true, data: { a: 1 } });
});

test("passes on the service's own short messages", () => {
  expect(readToolReply(result("No such project.", true), "application/json")).toEqual({
    ok: false,
    error: "No such project.",
  });
});

test("hides technical messages", () => {
  const reply = readToolReply(result('Input validation error: [{"code":"too_big"}]', true), "application/json");
  expect(reply).toEqual({ ok: false, error: "Something in that didn't fit. Check it and try again." });
});

test("says so when the answer can't be read", () => {
  for (const body of ["", "<html>", "{}", result("not json")]) {
    expect(readToolReply(body, "application/json").ok).toBe(false);
  }
});
