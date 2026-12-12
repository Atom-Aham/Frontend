"use client";

import { useEffect, useReducer } from "react";
import { subscribeToEvents } from "@/lib/events";
import { applyEvent, createState, type ConversationState } from "@/lib/events/reducer";
import type { ConversationDetail } from "@/mocks";

/** Starts from the saved conversation, then applies live updates to it. */
export function useConversationEvents(detail: ConversationDetail): ConversationState {
  const [state, dispatch] = useReducer(applyEvent, null, () =>
    createState(detail.tasks, detail.findings, detail.understanding),
  );
  const { id } = detail.conversation;
  useEffect(() => subscribeToEvents(id, dispatch), [id]);
  return state;
}
