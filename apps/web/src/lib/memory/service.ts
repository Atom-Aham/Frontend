import { createHash, randomBytes, randomUUID } from "node:crypto";
import { readToolReply, type ToolReply } from "./reply";
import { MCP_URL, MEMORY_URL } from "./settings";

/** Runs only on the website's server, so the browser never sees a token. */

export type Tokens = { access: string; refresh: string; expiresIn: number };

/** The service said no, and trying again with the same input won't help. */
export class RefusedError extends Error {}

/** The service wants a pause before it is asked again. */
export class BusyError extends Error {
  constructor(readonly retryAfter: number) {
    super("The memory service is rate limiting");
  }
}

const TIMEOUT = 15_000;

export const randomSecret = () => randomBytes(32).toString("base64url");
const challenge = (verifier: string) => createHash("sha256").update(verifier).digest("base64url");

/**
 * The service limits sign-ins per visitor. Without this, everyone would count as
 * one visitor: this website's server.
 */
function visitor(request: Request): Record<string, string> {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return ip ? { "x-forwarded-for": ip } : {};
}

async function post(request: Request, path: string, body: object) {
  const response = await fetch(`${MEMORY_URL}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...visitor(request) },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (response.ok) return response.json();
  const message = `${path} answered ${response.status}`;
  throw response.status === 400 || response.status === 401 ? new RefusedError(message) : new Error(message);
}

/**
 * Where to send the browser to sign in. The service limits how many clients one
 * address may register, so a browser keeps using the one it has (`saved`).
 */
export async function startSignIn(
  request: Request,
  saved: string | undefined,
  callback: string,
  state: string,
  verifier: string,
): Promise<{ clientId: string; address: URL }> {
  if (saved) {
    const address = signInAddress(saved, callback, state, verifier);
    // The sign-in page itself says whether the service still knows the client.
    const { status } = await fetch(address, { redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(TIMEOUT) });
    if (status >= 500) throw new Error(`/oauth/authorize answered ${status}`);
    if (status < 400) return { clientId: saved, address };
  }
  const clientId = await registerWebsite(request, callback);
  return { clientId, address: signInAddress(clientId, callback, state, verifier) };
}

/** Introduces this website to the service, which then allows `callback` as the way back. */
async function registerWebsite(request: Request, callback: string): Promise<string> {
  const { client_id } = await post(request, "/oauth/register", {
    client_name: "ATOM website",
    redirect_uris: [callback],
    token_endpoint_auth_method: "none",
  });
  if (typeof client_id !== "string") throw new Error("No client_id came back");
  return client_id;
}

function signInAddress(clientId: string, callback: string, state: string, verifier: string): URL {
  const url = new URL(`${MEMORY_URL}/oauth/authorize`);
  url.search = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: callback,
    state,
    code_challenge: challenge(verifier),
    code_challenge_method: "S256",
    resource: MCP_URL,
    scope: "mcp",
  }).toString();
  return url;
}

async function tokens(request: Request, body: object): Promise<Tokens> {
  const { access_token, refresh_token, expires_in } = await post(request, "/oauth/token", body);
  if (typeof access_token !== "string" || typeof refresh_token !== "string") {
    throw new Error("No tokens came back");
  }
  return { access: access_token, refresh: refresh_token, expiresIn: Number(expires_in) || 3600 };
}

export const exchangeCode = (
  request: Request,
  input: { clientId: string; code: string; verifier: string; callback: string },
) =>
  tokens(request, {
    grant_type: "authorization_code",
    client_id: input.clientId,
    code: input.code,
    code_verifier: input.verifier,
    redirect_uri: input.callback,
  });

export const refreshTokens = (request: Request, clientId: string, refresh: string) =>
  tokens(request, { grant_type: "refresh_token", client_id: clientId, refresh_token: refresh });

export const revokeToken = (request: Request, clientId: string, token: string) =>
  post(request, "/oauth/revoke", { client_id: clientId, token });

/**
 * One of the service's `/account` calls. They are not tools, so AI apps can't make them.
 * Null when the access token is no longer good.
 */
export async function callAccount(access: string, path: string, body?: object): Promise<Response | null> {
  const response = await fetch(`${MEMORY_URL}/account/${path}`, {
    method: body ? "POST" : "GET",
    headers: { authorization: `Bearer ${access}`, "content-type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT),
  });
  return response.status === 401 ? null : response;
}

/** Null when the access token is no longer good. `requestId` also appears in the service's log. */
export async function callTool(
  access: string,
  name: string,
  input: unknown,
  requestId: string = randomUUID(),
): Promise<ToolReply | null> {
  const response = await fetch(MCP_URL, {
    method: "POST",
    headers: {
      authorization: `Bearer ${access}`,
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      "x-request-id": requestId,
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: input } }),
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (response.status === 401) return null;
  if (response.status === 429) throw new BusyError(Number(response.headers.get("retry-after")) || 60);
  if (!response.ok) throw new Error(`/mcp answered ${response.status}`);
  return readToolReply(await response.text(), response.headers.get("content-type") ?? "");
}
