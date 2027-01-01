import { readAllNotes, readAllProjects, readFullExport, readInbox } from "./pages";
import type { ConnectedApp, MemoryTool, MemoryTools, NoteList } from "./types";

/** An error with a message that is fine to show. */
export class MemoryError extends Error {}

export const messageOf = (error: unknown) =>
  error instanceof MemoryError ? error.message : "That didn't work. Check your connection and try again.";

/** Calls the memory service through this website. */
export const memory = <T extends MemoryTool>(tool: T, input: MemoryTools[T]["input"]) =>
  call<MemoryTools[T]["output"]>(`/api/memory/${tool}`, input);

/** Renews the session once if it ran out. */
async function call<T>(path: string, input: object = {}): Promise<T> {
  let response = await send(path, input);
  if (response.status === 401 && (await renew())) {
    response = await send(path, input);
    // Just renewed and still refused: end the session, or every page would renew it for ever.
    if (response.status === 401 && (await response.json().catch(() => null))?.refused) {
      await fetch("/auth/memory/sign-out", { method: "POST" }).catch(() => {});
    }
  }
  if (response.status === 401) {
    // Leaving would lose what is typed. Signing in from another tab signs this one in too.
    if (document.querySelector("[data-unsaved]")) {
      throw new MemoryError("You're signed out. Sign in from a new tab, then try again here.");
    }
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

const send = (path: string, input: object) =>
  fetch(path, {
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

const from = (offset: number) => (offset ? { offset } : {});

export const loadProjects = () => readAllProjects((offset) => memory("list_projects", from(offset)));

export const loadInbox = (pages: number) => readInbox((offset) => memory("inbox", from(offset)), pages);

/** Every note in a project. The service sends them a page at a time. */
export const loadNotes = (projectId: string): Promise<NoteList> =>
  readAllNotes((offset) =>
    memory("recall", { project_id: projectId, include_outdated: true, ...from(offset) }),
  );

/** Everything the person owns, as one file to keep. */
export const exportEverything = () =>
  readFullExport((offset, revision) => memory("export_notes", { ...from(offset), ...(revision && offset ? { revision } : {}) }));

/** What the account page can do. A password goes through this website, never through an AI app. */
export const account = {
  apps: () => call<{ apps: ConnectedApp[] }>("/api/account/apps"),
  /** Signing another app out takes the password: AI apps hold tokens too. */
  disconnect: (clientId: string, password: string) =>
    call("/api/account/disconnect", { client_id: clientId, password }),
  changePassword: (current: string, next: string) =>
    call("/api/account/password", { current_password: current, new_password: next }),
  /** Also ends the session here. */
  remove: (password: string) => call("/api/account/delete", { password }),
};
