/** Where the ATOM memory service runs, without a slash at the end. */
export const MEMORY_URL = (
  process.env.NEXT_PUBLIC_MEMORY_URL?.trim() || "https://api.atom.ahamtatva.in"
).replace(/\/+$/, "");

/** The address people paste into their AI app. */
export const MCP_URL = `${MEMORY_URL}/mcp`;
