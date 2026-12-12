"use client";

import { useEffect, useReducer } from "react";
import type { Finding, Task } from "@atom/contracts";
import { subscribeToEvents } from "@/lib/events";
import { applyEvent, createState, type ConversationState } from "@/lib/events/reducer";

/** Starts from the saved tasks and findings, then applies live updates to them. */
export function useConversationEvents(
  conversationId: string,
  tasks: Task[],
  findings: Finding[],
): ConversationState {
  const [state, dispatch] = useReducer(applyEvent, null, () => createState(tasks, findings));
  useEffect(() => subscribeToEvents(conversationId, dispatch), [conversationId]);
  return state;
}
