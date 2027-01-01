/** Where the ATOM memory service runs, without a slash at the end. */
export const MEMORY_URL = (
  process.env.NEXT_PUBLIC_MEMORY_URL?.trim() ||
  // `next dev` talks to a service on this computer, so trying things out can't change real notes.
  (process.env.NODE_ENV === "development" ? "http://127.0.0.1:8080" : "https://api.atom.ahamtatva.in")
).replace(/\/+$/, "");

/** An address on this website. SITE_URL fixes the public one when a proxy hides it. */
export const siteUrl = (path: string, requestUrl: string) => new URL(path, process.env.SITE_URL?.trim() || requestUrl);

/** Where the service sends people back after sign-in. */
export const callbackUrl = (requestUrl: string) => siteUrl("/auth/memory/callback", requestUrl).href;

/** The address people paste into their AI app. */
export const MCP_URL = `${MEMORY_URL}/mcp`;
