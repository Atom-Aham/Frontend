import type { MemoryTool, MemoryTools, NoteKind, NoteList } from "./types";
import { NOTE_KINDS } from "./types";

/** An error with a message that is fine to show. */
export class MemoryError extends Error {}

export const messageOf = (error: unknown) =>
  error instanceof MemoryError ? error.message : "That didn't work. Check your connection and try again.";

/** Calls the memory service through this website. Renews the session once if it ran out. */
export async function memory<T extends MemoryTool>(
  tool: T,
  input: MemoryTools[T]["input"],
): Promise<MemoryTools[T]["output"]> {
  let response = await send(tool, input);
  if (response.status === 401 && (await renew())) response = await send(tool, input);
  if (response.status === 401) {
    const here = window.location.pathname;
    window.location.replace(`/sign-in?next=${encodeURIComponent(here)}`);
    // The page is leaving. Don't flash an error on the way out.
    return new Promise(() => {});
  }
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    throw new MemoryError(body?.error ?? "ATOM's memory isn't answering right now. Try again in a moment.");
  }
  return body;
}

const send = (tool: string, input: object) =>
  fetch(`/api/memory/${tool}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });

/**
 * One tab at a time: using a refresh token twice signs the person out. Whoever
 * comes second finds a fresh session and does nothing. False means signed out.
 */
async function renew(): Promise<boolean> {
  const ask = async () => {
    const { status } = await fetch("/auth/memory/refresh", { method: "POST" });
    if (status === 401) return false;
    if (status >= 400) throw new MemoryError("ATOM's memory isn't answering right now. Try again in a moment.");
    return true;
  };
  return navigator.locks ? navigator.locks.request("atom-refresh", ask) : ask();
}

export async function signOut() {
  await fetch("/auth/memory/sign-out", { method: "POST" }).catch(() => {});
  // A fresh page load, so nothing of this person stays in memory.
  window.location.replace("/sign-in");
}

/**
 * Every note in a project. The service sends at most about 8,000 characters at a
 * time, so a bigger project is read one kind at a time.
 */
export async function loadNotes(projectId: string): Promise<NoteList> {
  const read = (kind?: NoteKind) =>
    memory("recall", { project_id: projectId, include_outdated: true, ...(kind ? { kind } : {}) });
  const all = await read();
  if (!all.omitted) return all;
  const parts = await Promise.all(NOTE_KINDS.map((kind) => read(kind)));
  return {
    notes: parts.flatMap(({ notes }) => notes),
    omitted: parts.reduce((sum, { omitted }) => sum + omitted, 0),
  };
}

