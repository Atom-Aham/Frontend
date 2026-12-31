import { afterEach, expect, test } from "bun:test";
import { startSignIn } from "../apps/web/src/lib/memory/service";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

/** A service that knows the client ids in `known`. Returns what was asked of it. */
function service(known: string[]) {
  const asked: string[] = [];
  globalThis.fetch = (async (input: string | URL) => {
    const url = new URL(input);
    asked.push(url.pathname);
    if (url.pathname === "/oauth/register") return Response.json({ client_id: "new" }, { status: 201 });
    return new Response("", { status: known.includes(url.searchParams.get("client_id")!) ? 200 : 400 });
  }) as typeof fetch;
  return asked;
}

const start = (saved: string | undefined) =>
  startSignIn(new Request("https://atom.test/auth/memory/start"), saved, "https://atom.test/cb", "state", "verifier");

test("registers a browser that has no client yet", async () => {
  const asked = service([]);
  const { clientId, address } = await start(undefined);
  expect(clientId).toBe("new");
  expect(address.searchParams.get("client_id")).toBe("new");
  expect(asked).toEqual(["/oauth/register"]);
});

test("uses the same client again instead of registering on every click", async () => {
  const asked = service(["mine"]);
  expect((await start("mine")).clientId).toBe("mine");
  expect(asked).toEqual(["/oauth/authorize"]);
});

test("registers again when the service no longer knows the client", async () => {
  service([]);
  expect((await start("gone")).clientId).toBe("new");
});
