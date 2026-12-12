/**
 * FAKE example data. The people, sources and quotes are all made up.
 *
 * This is how the conversation looks when it opens: an in-person workshop with
 * four tasks waiting. `live-events.ts` holds what happens next.
 */
import type {
  Conversation,
  Finding,
  Message,
  Plan,
  Task,
  Understanding,
} from "@atom/contracts";

const conversation_id = "workshop";

export const conversation: Conversation = {
  id: conversation_id,
  user_id: "user-demo",
  title: "Data storytelling workshop",
  created_at: "2026-12-10T09:00:00Z",
};

export const messages: Message[] = [
  {
    id: "msg-1",
    conversation_id,
    role: "user",
    text: "I'm running a one-day data storytelling workshop for 30 people in March. Can you help me plan it?",
    created_at: "2026-12-10T09:00:00Z",
  },
  {
    id: "msg-2",
    conversation_id,
    role: "atom",
    text: "Yes. I'm assuming everyone can meet in person. I've split the work into four tasks: venues, travel, lunch and the agenda. I'll start now and ask you when I need something.",
    created_at: "2026-12-10T09:01:00Z",
  },
];

export const understanding: Understanding = {
  conversation_id,
  goal: "Run a one-day data storytelling workshop for 30 people in March.",
  decisions: ["It's for 30 people", "It takes one day", "It happens in March"],
  open_questions: ["Which venue?", "Does anyone have food allergies?"],
  assumptions: [
    { id: "asm-in-person", text: "Everyone can meet in person", status: "assumed" },
    { id: "asm-beginner", text: "Most people are new to the topic", status: "assumed" },
  ],
  version: 1,
};

export const plans: Plan[] = [
  { id: "plan-1", conversation_id, understanding_version: 1, status: "approved" },
];

export const tasks: Task[] = [
  {
    id: "task-venues",
    plan_id: "plan-1",
    title: "Compare venues",
    instructions: "Find venues that fit 30 people for one day.",
    depends_on: [],
    assumption_ids: ["asm-in-person"],
    status: "queued",
    agent_kind: "research",
  },
  {
    id: "task-travel",
    plan_id: "plan-1",
    title: "Check travel costs",
    instructions: "Work out what it costs to bring everyone together.",
    depends_on: [],
    assumption_ids: ["asm-in-person"],
    status: "queued",
    agent_kind: "research",
  },
  {
    id: "task-lunch",
    plan_id: "plan-1",
    title: "Plan lunch",
    instructions: "Suggest a lunch that works for the whole group.",
    depends_on: [],
    assumption_ids: ["asm-in-person"],
    status: "queued",
    agent_kind: "planning",
  },
  {
    id: "task-agenda",
    plan_id: "plan-1",
    title: "Draft the agenda",
    instructions: "Write a beginner-friendly agenda with breaks and exercises.",
    depends_on: [],
    assumption_ids: ["asm-beginner"],
    status: "queued",
    agent_kind: "writing",
  },
];

/** Findings arrive live, so there are none when the conversation opens. */
export const findings: Finding[] = [];
