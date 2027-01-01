"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { loadInbox, loadProjects, memory, messageOf } from "@/lib/memory/client";
import type { Inbox, Person, ProjectList } from "@/lib/memory/types";

type MemoryState = {
  account: Person | null;
  /** Null while they load. */
  projects: ProjectList | null;
  inbox: Inbox | null;
  problem: string | null;
  /** Reads the projects and the inbox again, after a change. */
  reload: () => Promise<void>;
  /** Adds the next page of older items to the inbox. */
  showOlder: () => Promise<void>;
};

const MemoryContext = createContext<MemoryState | null>(null);

export function useMemory(): MemoryState {
  const state = useContext(MemoryContext);
  if (!state) throw new Error("useMemory needs MemoryProvider around it");
  return state;
}

/** What every dashboard page needs: who is signed in, their projects and their inbox. */
export function MemoryProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Omit<MemoryState, "reload" | "showOlder">>({
    account: null,
    projects: null,
    inbox: null,
    problem: null,
  });
  const latest = useRef(0);
  const signedInAs = useRef<Person | null>(null);
  const inboxPages = useRef(1);

  /** A change made here can't change who is signed in, so it doesn't ask again. */
  const load = useCallback(async (askWho: boolean) => {
    const mine = ++latest.current;
    try {
      const [account, projects, inbox] = await Promise.all([
        (!askWho && signedInAs.current) || memory("whoami", {}).then((reply) => reply.account),
        loadProjects(),
        loadInbox(inboxPages.current),
      ]);
      // A slower, older answer must not replace a newer one.
      if (mine !== latest.current) return;
      signedInAs.current = account;
      setState({ account, projects, inbox, problem: null });
    } catch (error) {
      if (mine === latest.current) setState((current) => ({ ...current, problem: messageOf(error) }));
    }
  }, []);

  const reload = useCallback(() => load(false), [load]);
  const showOlder = useCallback(() => {
    inboxPages.current++;
    return load(false);
  }, [load]);

  useEffect(() => {
    void load(true);
    // An AI app may have saved something while this tab was in the background, or another
    // tab may have signed in as someone else.
    const onReturn = () => document.visibilityState === "visible" && void load(true);
    document.addEventListener("visibilitychange", onReturn);
    return () => document.removeEventListener("visibilitychange", onReturn);
  }, [load]);

  return <MemoryContext value={{ ...state, reload, showOlder }}>{children}</MemoryContext>;
}

/** What waits for the person: invitations and questions without an answer. */
export function waitingCount(inbox: Inbox | null): number {
  if (!inbox) return 0;
  if (inbox.totals) return inbox.totals.invites + inbox.totals.waiting_for_me;
  return inbox.invites.length + inbox.questions_for_me.filter((q) => q.answer === null && q.has_access).length;
}
