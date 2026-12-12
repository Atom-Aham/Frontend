/**
 * The one place the app listens for live updates.
 * To go live, change `source` to `supabaseEventSource`.
 */
import type { Event } from "@atom/contracts";
import { mockEventSource } from "./mock-event-source";
import type { EventSourceAdapter, Unsubscribe } from "./types";

const source: EventSourceAdapter = mockEventSource;

export function subscribeToEvents(
  conversationId: string,
  onEvent: (event: Event) => void,
): Unsubscribe {
  return source.subscribe(conversationId, onEvent);
}
