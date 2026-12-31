import { afterEach, expect, test } from "bun:test";
import { memory, MemoryError } from "../apps/web/src/lib/memory/client";

const real = { fetch: globalThis.fetch, window: globalThis.window, document: globalThis.document };
afterEach(() => Object.assign(globalThis, real));

/** A page whose calls to the memory service get `replies` in turn. */
function page(replies: Response[], { isUnsaved = false } = {}) {
  const sent: string[] = [];
  const left: string[] = [];
  Object.assign(globalThis, {
    window: { location: { pathname: "/memory", replace: (to: string) => left.push(to) } },
    document: { querySelector: () => (isUnsaved ? {} : null) },
    fetch: async (path: string) => {
      sent.push(path);
      if (path === "/auth/memory/refresh" || path === "/auth/memory/sign-out") {
        return new Response(null, { status: 204 });
      }
      return replies.shift()!;
    },
  });
  return { sent, left };
}

const no = (extra = {}) => Response.json({ error: "Please sign in again.", ...extra }, { status: 401 });
const whoami = () => memory("whoami", {});
const settle = () => new Promise((resolve) => setTimeout(resolve, 10));

test("renews the session once and carries on", async () => {
  const { sent } = page([no(), Response.json({ account: { name: "Ann" } })]);
  expect(await whoami()).toEqual({ account: { name: "Ann" } } as never);
  expect(sent).toEqual(["/api/memory/whoami", "/auth/memory/refresh", "/api/memory/whoami"]);
});

test("ends the session when a token just renewed is refused, so pages don't renew for ever", async () => {
  const { sent, left } = page([no({ refused: true }), no({ refused: true })]);
  void whoami();
  await settle();
  expect(sent).toContain("/auth/memory/sign-out");
  expect(left).toEqual(["/sign-in?next=%2Fmemory"]);
});

test("stays on a page with typed words instead of losing them", async () => {
  const { left } = page([no(), no()], { isUnsaved: true });
  await expect(whoami()).rejects.toThrow(MemoryError);
  expect(left).toEqual([]);
});
