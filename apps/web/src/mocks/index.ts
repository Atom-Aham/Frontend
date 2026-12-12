/**
 * The pages read their data from here. When the real backend is ready,
 * replace these functions and the pages can stay mostly the same.
 */
import type {
  Conversation,
  Event,
  Finding,
  Message,
  Plan,
  Task,
  Understanding,
} from "@atom/contracts";
import { samples, type Sample } from "./samples";
import * as workshop from "./workshop";

export type ConversationDetail = {
  conversation: Conversation;
  messages: Message[];
  understanding: Understanding | null;
  plans: Plan[];
  /** Tasks and findings as they were before anything in `history`. */
  tasks: Task[];
  findings: Finding[];
  /** Saved updates, oldest first. */
  history: Event[];
};

/** The "New conversation" button opens this empty one. Nothing is saved yet. */
export const NEW_CONVERSATION_ID = "new";

const emptyConversation: ConversationDetail = {
  conversation: {
    id: NEW_CONVERSATION_ID,
    user_id: workshop.conversation.user_id,
    title: "New conversation",
    created_at: workshop.conversation.created_at,
  },
  messages: [],
  understanding: null,
  plans: [],
  tasks: [],
  findings: [],
  history: [],
};

/** Newest first. */
const conversations: ConversationDetail[] = [
  { ...workshop, history: [] },
  ...samples.map(toConversationDetail),
];

export function listConversations(): Conversation[] {
  return conversations.map(({ conversation }) => conversation);
}

export function getConversation(id: string): ConversationDetail | null {
  if (id === NEW_CONVERSATION_ID) return emptyConversation;
  return conversations.find(({ conversation }) => conversation.id === id) ?? null;
}

function toConversationDetail(sample: Sample): ConversationDetail {
  const { id } = sample;
  const startTime = Date.parse(`${sample.day}T09:00:00Z`);
  const minutesIn = (minutes: number) => new Date(startTime + minutes * 60_000).toISOString();

  return {
    conversation: {
      id,
      user_id: workshop.conversation.user_id,
      title: sample.title,
      created_at: minutesIn(0),
    },
    messages: sample.chat.map(([role, text], index) => ({
      id: `${id}-message-${index + 1}`,
      conversation_id: id,
      role,
      text,
      created_at: minutesIn(index),
    })),
    understanding: sample.understanding,
    plans: [
      {
        id: `plan-${id}`,
        conversation_id: id,
        understanding_version: sample.understanding.version,
        status: "approved",
      },
    ],
    tasks: sample.tasks,
    findings: [],
    history: sample.history.map(
      ({ type, payload }, index) =>
        ({
          id: `${id}-history-${index + 1}`,
          conversation_id: id,
          type,
          payload,
          created_at: minutesIn(10 + index * 4),
        }) as Event,
    ),
  };
}
