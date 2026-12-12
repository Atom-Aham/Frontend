import type { Event } from "@atom/contracts";

export type Unsubscribe = () => void;

/** Anything that can deliver live updates: the mock now, Supabase later. */
export type EventSourceAdapter = {
  subscribe(conversationId: string, onEvent: (event: Event) => void): Unsubscribe;
};
