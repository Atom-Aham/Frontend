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
import * as workshop from "./workshop";

export type ConversationDetail = {
  conversation: Conversation;
  messages: Message[];
  understanding: Understanding | null;
  plans: Plan[];
  tasks: Task[];
  findings: Finding[];
  events: Event[];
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
  events: [],
};

export function listConversations(): Conversation[] {
  return [workshop.conversation];
}

export function getConversation(id: string): ConversationDetail | null {
  if (id === workshop.conversation.id) return { ...workshop };
  if (id === NEW_CONVERSATION_ID) return emptyConversation;
  return null;
}
