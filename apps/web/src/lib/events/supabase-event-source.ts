/**
 * STUB: not connected yet, and nothing uses it.
 *
 * Plan, once the `events` table exists:
 * 1. Create a Supabase browser client.
 * 2. Open a channel and listen for INSERTs on `events`, filtered by
 *    `conversation_id=eq.<conversationId>`.
 * 3. Check each new row, then pass it to `onEvent`.
 * 4. Also load the events that were saved before the channel opened, so none
 *    are missed. The reducer already skips events it has seen.
 * 5. Return a function that removes the channel.
 */
import type { EventSourceAdapter } from "./types";

export const supabaseEventSource: EventSourceAdapter = {
  subscribe() {
    throw new Error("Supabase live updates aren't connected yet. Use mockEventSource.");
  },
};
