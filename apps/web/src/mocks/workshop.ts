/**
 * FAKE example data. The people, sources and quotes are all made up.
 *
 * Story: the user plans an in-person workshop, then says it must be online.
 * ATOM stops the work that no longer fits and starts a new plan.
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
    text: "Yes. I'm assuming it's in person, so I've started comparing venues for 30 people. I'll draft an agenda after that.",
    created_at: "2026-12-10T09:01:00Z",
  },
  {
    id: "msg-3",
    conversation_id,
    role: "user",
    text: "Change of plan: it has to be online. Half the team can't travel.",
    created_at: "2026-12-10T09:14:00Z",
  },
  {
    id: "msg-4",
    conversation_id,
    role: "atom",
    text: "Got it, it's online now. I stopped the venue search and made a new plan.\n\nBefore you fix the date: I found that people lose focus in full-day online sessions. Two half-days would suit this group better. Should I plan it that way?",
    created_at: "2026-12-10T09:22:00Z",
  },
];

export const understanding: Understanding = {
  conversation_id,
  goal: "Run an online data storytelling workshop for 30 people in March.",
  decisions: ["The workshop is online", "It's for 30 people", "It happens in March"],
  open_questions: ["One full day, or two half-days?", "Should sessions be recorded?"],
  assumptions: [
    { id: "asm-in-person", text: "Everyone can meet in person", status: "rejected" },
    { id: "asm-online", text: "Everyone can join a video call", status: "confirmed" },
    { id: "asm-beginner", text: "Most people are new to the topic", status: "assumed" },
  ],
  version: 2,
};

export const plans: Plan[] = [
  { id: "plan-1", conversation_id, understanding_version: 1, status: "superseded" },
  { id: "plan-2", conversation_id, understanding_version: 2, status: "approved" },
];

export const tasks: Task[] = [
  {
    id: "task-venues",
    plan_id: "plan-1",
    title: "Compare venues",
    instructions: "Find venues that fit 30 people for one day.",
    depends_on: [],
    assumption_ids: ["asm-in-person"],
    status: "cancelled",
    agent_kind: "research",
  },
  {
    id: "task-format",
    plan_id: "plan-2",
    title: "Find the best online format",
    instructions: "Look at how long online workshops should run and why.",
    depends_on: [],
    assumption_ids: ["asm-online"],
    status: "done",
    agent_kind: "research",
  },
  {
    id: "task-tools",
    plan_id: "plan-2",
    title: "Compare video call tools",
    instructions: "Compare tools that support small group rooms for 30 people.",
    depends_on: [],
    assumption_ids: ["asm-online"],
    status: "running",
    agent_kind: "research",
  },
  {
    id: "task-schedule",
    plan_id: "plan-2",
    title: "Choose the schedule",
    instructions: "Ask whether to run one full day or two half-days.",
    depends_on: ["task-format"],
    assumption_ids: ["asm-online"],
    status: "needs_input",
    agent_kind: "planning",
  },
  {
    id: "task-agenda",
    plan_id: "plan-2",
    title: "Draft the agenda",
    instructions: "Write a beginner-friendly agenda with breaks and exercises.",
    depends_on: ["task-schedule", "task-tools"],
    assumption_ids: ["asm-online", "asm-beginner"],
    status: "queued",
    agent_kind: "writing",
  },
];

export const findings: Finding[] = [
  {
    id: "find-half-days",
    task_id: "task-format",
    summary: "Two half-days work better online than one full day.",
    evidence: [
      {
        quote: "Attention dropped sharply after the third hour on a call.",
        source_url: "https://example.com/online-workshop-study",
        retrieved_at: "2026-12-10T09:19:00Z",
      },
    ],
    assumption_ids: ["asm-online"],
    validity: "current",
  },
  {
    id: "find-small-groups",
    task_id: "task-format",
    summary: "Groups of four or five get the most people talking.",
    evidence: [
      {
        quote: "In groups of five or fewer, nearly everyone spoke.",
        source_url: "https://example.com/small-group-guide",
        retrieved_at: "2026-12-10T09:20:00Z",
      },
    ],
    assumption_ids: ["asm-online"],
    validity: "current",
  },
  {
    id: "find-venue",
    task_id: "task-venues",
    summary: "The Riverside Hall fits 30 people and is free in March.",
    evidence: [
      {
        quote: "Main room seats 40. March dates available.",
        source_url: "https://example.com/riverside-hall",
        retrieved_at: "2026-12-10T09:08:00Z",
      },
    ],
    assumption_ids: ["asm-in-person"],
    validity: "stale",
  },
];

/** Not shown on screen yet. These will drive the live updates later. */
export const events: Event[] = [
  {
    id: "evt-1",
    conversation_id,
    type: "task.started",
    payload: { task_id: "task-venues" },
    created_at: "2026-12-10T09:02:00Z",
  },
  {
    id: "evt-2",
    conversation_id,
    type: "finding.created",
    payload: { finding_id: "find-venue", task_id: "task-venues" },
    created_at: "2026-12-10T09:08:00Z",
  },
  {
    id: "evt-3",
    conversation_id,
    type: "task.started",
    payload: { task_id: "task-format" },
    created_at: "2026-12-10T09:15:00Z",
  },
  {
    id: "evt-4",
    conversation_id,
    type: "finding.created",
    payload: { finding_id: "find-half-days", task_id: "task-format" },
    created_at: "2026-12-10T09:19:00Z",
  },
  {
    id: "evt-5",
    conversation_id,
    type: "finding.created",
    payload: { finding_id: "find-small-groups", task_id: "task-format" },
    created_at: "2026-12-10T09:20:00Z",
  },
  {
    id: "evt-6",
    conversation_id,
    type: "task.completed",
    payload: { task_id: "task-format" },
    created_at: "2026-12-10T09:20:30Z",
  },
  {
    id: "evt-7",
    conversation_id,
    type: "task.started",
    payload: { task_id: "task-tools" },
    created_at: "2026-12-10T09:21:00Z",
  },
  {
    id: "evt-8",
    conversation_id,
    type: "task.needs_input",
    payload: {
      task_id: "task-schedule",
      question: "One full day, or two half-days?",
    },
    created_at: "2026-12-10T09:22:00Z",
  },
  {
    id: "evt-9",
    conversation_id,
    type: "task.progress",
    payload: { task_id: "task-tools", note: "2 of 4 tools compared" },
    created_at: "2026-12-10T09:25:00Z",
  },
];
