/** The website's own handlers, with a pretend memory service behind them. */
import { afterEach, expect, test } from "bun:test";
import { NextRequest } from "../apps/web/node_modules/next/server";
import { POST as account } from "../apps/web/src/app/api/account/[action]/route";
import { POST as tool } from "../apps/web/src/app/api/memory/[tool]/route";
import { GET as callback } from "../apps/web/src/app/auth/memory/callback/route";
import { POST as refresh } from "../apps/web/src/app/auth/memory/refresh/route";
import { proxy } from "../apps/web/src/proxy";

const SITE = "https://atom.test";
const realFetch = globalThis.fetch;
const realError = console.error;
afterEach(() => {
  globalThis.fetch = realFetch;
  console.error = realError;
});

/** Answers every call to the service with `reply`, and notes what was asked. */
function service(reply: (path: string, body: string) => Response) {
  const asked: { path: string; body: string }[] = [];
  globalThis.fetch = (async (input: string | URL, init?: RequestInit) => {
    const call = { path: new URL(input).pathname, body: String(init?.body ?? "") };
    asked.push(call);
    return reply(call.path, call.body);
  }) as typeof fetch;
  console.error = () => {};
  return asked;
}

function request(path: string, { cookies = {} as Record<string, string>, body = undefined as object | undefined, site = "same-origin", method = "POST" } = {}) {
  const cookie = Object.entries(cookies).map(([name, value]) => `${name}=${encodeURIComponent(value)}`).join("; ");
  return new NextRequest(`${SITE}${path}`, {
    method,
    headers: { cookie, "sec-fetch-site": site },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

const params = <T>(value: T) => ({ params: Promise.resolve(value) });
const session = { "atom-access": "at", "atom-refresh": "web~rt", "atom-client": "web" };
const set = (response: Response) => response.headers.getSetCookie().join("\n");
const tokens = { access_token: "at2", refresh_token: "rt2", expires_in: 3600 };
const callTool = (cookies: Record<string, string>, site?: string) =>
  tool(request("/api/memory/whoami", { cookies, body: {}, site }), params({ tool: "whoami" }) as never);
const accountCall = (action: string, body: object) =>
  account(request(`/api/account/${action}`, { cookies: session, body }), params({ action }) as never);

test("passes nothing on from another website, or without a session", async () => {
  const asked = service(() => Response.json({}));
  expect((await callTool(session, "cross-site")).status).toBe(403);
  expect((await callTool({})).status).toBe(401);
  expect(asked).toHaveLength(0);
});

test("drops the access cookie the service refused, so the next refresh rotates", async () => {
  service(() => new Response(null, { status: 401 }));
  const response = await callTool(session);
  expect(response.status).toBe(401);
  expect(set(response)).toMatch(/atom-access=;/);
});

test("keeps a rate limit as one, with how long to wait", async () => {
  service(() => new Response(null, { status: 429, headers: { "retry-after": "300" } }));
  const response = await callTool(session);
  expect(response.status).toBe(429);
  expect(response.headers.get("retry-after")).toBe("300");
  expect((await response.json()).error).toContain("5 minutes");
});

test("saves the new session after a password change without showing the tokens to the page", async () => {
  service(() => Response.json({ changed: true, ...tokens }));
  const response = await accountCall("password", { current_password: "a", new_password: "b" });
  expect(await response.json()).toEqual({ changed: true });
  expect(set(response)).toContain("atom-access=at2");
  expect(set(response)).toContain("atom-refresh=web~rt2");
});

test("forgets the browser's client too when the account is deleted", async () => {
  service(() => Response.json({ deleted: true }));
  const response = await accountCall("delete", { password: "a" });
  expect(set(response)).toMatch(/atom-client=;/);
  expect(set(response)).toMatch(/atom-refresh=;/);
});

test("rotates a refresh token once, and ends the session when it is used again", async () => {
  const used = new Set<string>();
  service((_, body) => {
    const { refresh_token } = JSON.parse(body);
    if (used.has(refresh_token)) return Response.json({ error: "invalid_grant" }, { status: 400 });
    used.add(refresh_token);
    return Response.json(tokens);
  });
  const old = () => refresh(request("/auth/memory/refresh", { cookies: { "atom-refresh": "web~rt" } }));
  const first = await old();
  expect(first.status).toBe(204);
  expect(set(first)).toContain("atom-refresh=web~rt2");
  const second = await old();
  expect(second.status).toBe(401);
  expect(set(second)).toMatch(/atom-refresh=;/);
});

test("keeps the session when the service is down during a refresh", async () => {
  service(() => new Response(null, { status: 500 }));
  const response = await refresh(request("/auth/memory/refresh", { cookies: { "atom-refresh": "web~rt" } }));
  expect(response.status).toBe(502);
  expect(set(response)).toBe("");
});

const signingIn = JSON.stringify({ clientId: "web", state: "s", verifier: "v", next: "/memory/inbox" });
const comeBack = (query: string, cookies: Record<string, string> = { "atom-signing-in": signingIn }) =>
  callback(request(`/auth/memory/callback?${query}`, { cookies, method: "GET" }));

test("turns a code into a session only for the sign-in this browser started", async () => {
  const asked = service(() => Response.json(tokens));
  const good = await comeBack("code=c&state=s");
  expect(good.headers.get("location")).toBe(`${SITE}/memory/inbox`);
  expect(set(good)).toContain("atom-refresh=web~rt2");

  const forged = await comeBack("code=c&state=other");
  expect(forged.headers.get("location")).toContain("problem=expired");
  expect((await comeBack("code=c&state=s", {})).headers.get("location")).toContain("problem=expired");
  expect(asked).toHaveLength(1);
});

test("says a stopped sign-in was stopped", async () => {
  service(() => Response.json(tokens));
  const response = await comeBack("error=access_denied&state=s");
  expect(response.headers.get("location")).toContain("problem=cancelled");
});

test("sends visitors to sign in and hides the parked chat's addresses", () => {
  const open = (path: string, cookies = {}) => proxy(request(path, { cookies, method: "GET" }));
  expect(open("/memory/inbox").headers.get("location")).toBe(`${SITE}/sign-in?next=%2Fmemory%2Finbox`);
  expect(open("/sign-in", session).headers.get("location")).toBe(`${SITE}/memory`);
  for (const path of ["/api/plans/1/approve", "/api/conversations/1/messages", "/auth/callback"]) {
    expect(open(path, session).status).toBe(404);
  }
});

test("sends people to the public address when a proxy hides it", async () => {
  const hidden = (path: string, cookies: Record<string, string> = {}) =>
    proxy(new NextRequest(`http://10.0.0.5:3000${path}`, { headers: { cookie: Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join("; ") } }));
  process.env.SITE_URL = SITE;
  try {
    service(() => Response.json(tokens));
    expect(hidden("/memory").headers.get("location")).toBe(`${SITE}/sign-in?next=%2Fmemory`);
    const back = await callback(new NextRequest("http://10.0.0.5:3000/auth/memory/callback?code=c&state=s", { headers: { cookie: `atom-signing-in=${encodeURIComponent(signingIn)}` } }));
    expect(back.headers.get("location")).toBe(`${SITE}/memory/inbox`);
    expect(set(back)).toMatch(/atom-refresh=.*Secure/i);
    const posted = await tool(
      new NextRequest("http://10.0.0.5:3000/api/memory/whoami", { method: "POST", headers: { origin: SITE, cookie: "atom-access=at" }, body: "{}" }),
      params({ tool: "whoami" }) as never,
    );
    expect(posted.status).not.toBe(403); // the origin check knows the public address
  } finally {
    delete process.env.SITE_URL;
  }
  expect(hidden("/memory").headers.get("location")).toBe("http://10.0.0.5:3000/sign-in?next=%2Fmemory");
});
