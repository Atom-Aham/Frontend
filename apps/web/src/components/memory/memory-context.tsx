"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { memory, messageOf } from "@/lib/memory/client";
import type { Inbox, Person, ProjectList } from "@/lib/memory/types";

type MemoryState = {
  account: Person | null;
  /** Null while they load. */
  projects: ProjectList | null;
  inbox: Inbox | null;
  problem: string | null;
  /** Reads the projects and the inbox again, after a change. */
  reload: () => Promise<void>;
};

const MemoryContext = createContext<MemoryState | null>(null);

export function useMemory(): MemoryState {
  const state = useContext(MemoryContext);
  if (!state) throw new Error("useMemory needs MemoryProvider around it");
  return state;
}

/** What every dashboard page needs: who is signed in, their projects and their inbox. */
export function MemoryProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Omit<MemoryState, "reload">>({
    account: null,
    projects: null,
    inbox: null,
    problem: null,
  });
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const mine = ++latest.current;
    try {
      const [{ account }, projects, inbox] = await Promise.all([
        memory("whoami", {}),
        memory("list_projects", {}),
        memory("inbox", {}),
      ]);
      // A slower, older answer must not replace a newer one.
      if (mine === latest.current) setState({ account, projects, inbox, problem: null });
    } catch (error) {
      if (mine === latest.current) setState((current) => ({ ...current, problem: messageOf(error) }));
    }
  }, []);

  useEffect(() => {
    void reload();
    // An AI app may have saved something while this tab was in the background.
    const onReturn = () => document.visibilityState === "visible" && void reload();
    document.addEventListener("visibilitychange", onReturn);
    return () => document.removeEventListener("visibilitychange", onReturn);
  }, [reload]);

  return <MemoryContext value={{ ...state, reload }}>{children}</MemoryContext>;
}

/** What waits for the person: invitations and questions without an answer. */
export function waitingCount(inbox: Inbox | null): number {
  if (!inbox) return 0;
  return inbox.invites.length + inbox.questions_for_me.filter((q) => q.answer === null && q.has_access).length;
}
