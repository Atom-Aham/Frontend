/**
 * PRETEND live updates for the workshop story. `MockEventSource` plays them.
 * - `openingScript` plays when the conversation opens.
 * - `goOnlineScript` plays when the user says the workshop must be online.
 * - `lunchAnswerScript` plays when the user answers the lunch question.
 */
import type { Event, EventPayloads, EventType, Finding, Task, Understanding } from "@atom/contracts";
import { understanding } from "./workshop";

export type Step = {
  [Type in EventType]: { afterMs: number; type: Type; payload: EventPayloads[Type] };
}[EventType];

const venueFinding: Finding = {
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
  validity: "current",
};

const smallGroupsFinding: Finding = {
  id: "find-small-groups",
  task_id: "task-agenda",
  summary: "Groups of four or five get the most people talking.",
  evidence: [
    {
      quote: "In groups of five or fewer, nearly everyone spoke.",
      source_url: "https://example.com/small-group-guide",
      retrieved_at: "2026-12-10T09:12:00Z",
    },
  ],
  assumption_ids: ["asm-beginner"],
  validity: "current",
};

const halfDaysFinding: Finding = {
  id: "find-half-days",
  task_id: "task-agenda",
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
};

const videoToolsTask: Task = {
  id: "task-tools",
  plan_id: "plan-2",
  title: "Compare video call tools",
  instructions: "Compare tools that support small group rooms for 30 people.",
  depends_on: [],
  assumption_ids: ["asm-online"],
  status: "running",
  agent_kind: "research",
};

const FOOD_QUESTION = "Does anyone have food allergies?";
const FOOD_DECISION = "Lunch fits the food needs you told me";

export const openingScript: Step[] = [
  { afterMs: 1500, type: "task.started", payload: { task_id: "task-venues" } },
  {
    afterMs: 2000,
    type: "task.progress",
    payload: { task_id: "task-venues", note: "2 of 6 venues checked" },
  },
  { afterMs: 1500, type: "task.started", payload: { task_id: "task-travel" } },
  { afterMs: 2500, type: "finding.created", payload: { finding: venueFinding } },
  {
    afterMs: 2500,
    type: "task.failed",
    payload: {
      task_id: "task-travel",
      reason: "The train price website didn't answer after three tries.",
    },
  },
  { afterMs: 1500, type: "task.started", payload: { task_id: "task-lunch" } },
  {
    afterMs: 2000,
    type: "task.needs_input",
    payload: {
      task_id: "task-lunch",
      question: "Does anyone have food allergies or a special diet?",
    },
  },
  { afterMs: 2000, type: "task.started", payload: { task_id: "task-agenda" } },
  {
    afterMs: 2000,
    type: "task.progress",
    payload: { task_id: "task-venues", note: "5 of 6 venues checked" },
  },
  { afterMs: 2500, type: "finding.created", payload: { finding: smallGroupsFinding } },
  { afterMs: 3000, type: "task.completed", payload: { task_id: "task-agenda" } },
];

/** What ATOM understood last, after everything that has happened so far. */
function latestUnderstanding(past: Event[]): Understanding {
  const update = past.findLast((event) => event.type === "understanding.updated");
  return update ? update.payload.understanding : understanding;
}

export function lunchAnswerScript(past: Event[]): Step[] {
  const before = latestUnderstanding(past);
  return [
    {
      afterMs: 800,
      type: "understanding.updated",
      payload: {
        change: "Plan updated: you answered the food question.",
        understanding: {
          ...before,
          decisions: [...before.decisions, FOOD_DECISION],
          open_questions: before.open_questions.filter((question) => question !== FOOD_QUESTION),
          version: before.version + 1,
        },
      },
    },
    {
      afterMs: 1000,
      type: "task.progress",
      payload: { task_id: "task-lunch", note: "Planning lunch with your answer", status: "running" },
    },
    { afterMs: 3500, type: "task.completed", payload: { task_id: "task-lunch" } },
  ];
}

/** What happens depends on what ATOM had already done when the plan changed. */
export function goOnlineScript(past: Event[]): Step[] {
  const travelFailed = past.some(
    (event) => event.type === "task.failed" && event.payload.task_id === "task-travel",
  );
  const lunchDone = past.some(
    (event) => event.type === "task.completed" && event.payload.task_id === "task-lunch",
  );
  const venueFound = past.some(
    (event) => event.type === "finding.created" && event.payload.finding.id === venueFinding.id,
  );

  const stop = (task_id: string, note: string): Step => ({
    afterMs: 1000,
    type: "task.progress",
    payload: { task_id, note, status: "cancelled" },
  });

  const before = latestUnderstanding(past);

  return [
    {
      afterMs: 800,
      type: "understanding.updated",
      payload: {
        change: "Plan updated: the workshop is online now.",
        understanding: {
          ...before,
          goal: "Run an online data storytelling workshop for 30 people in March.",
          decisions: [
            ...before.decisions.filter(
              (decision) => decision !== "It takes one day" && decision !== FOOD_DECISION,
            ),
            "It happens online",
          ],
          open_questions: ["Which video call tool?", "One full day or two half-days?"],
          assumptions: [
            ...before.assumptions.map((assumption) =>
              assumption.id === "asm-in-person"
                ? { ...assumption, status: "rejected" as const }
                : assumption,
            ),
            { id: "asm-online", text: "Everyone can join a video call", status: "assumed" },
          ],
          version: before.version + 1,
        },
      },
    },
    stop("task-venues", "Stopped because an online workshop doesn't need a room."),
    ...(travelFailed ? [] : [stop("task-travel", "Stopped because nobody needs to travel.")]),
    ...(lunchDone ? [] : [stop("task-lunch", "Stopped because everyone will be at home.")]),
    ...(venueFound
      ? [
          {
            afterMs: 1200,
            type: "finding.created",
            payload: { finding: { ...venueFinding, validity: "stale" } },
          } satisfies Step,
        ]
      : []),
    { afterMs: 1500, type: "task.started", payload: { task_id: "task-agenda" } },
    {
      afterMs: 1000,
      type: "task.progress",
      payload: { task_id: "task-agenda", note: "Changing the agenda to suit video calls" },
    },
    {
      afterMs: 1500,
      type: "task.started",
      payload: { task_id: videoToolsTask.id, task: videoToolsTask },
    },
    { afterMs: 2500, type: "finding.created", payload: { finding: halfDaysFinding } },
    {
      afterMs: 2000,
      type: "task.progress",
      payload: { task_id: videoToolsTask.id, note: "2 of 4 tools compared" },
    },
    { afterMs: 2500, type: "task.completed", payload: { task_id: "task-agenda" } },
    { afterMs: 3000, type: "task.completed", payload: { task_id: videoToolsTask.id } },
  ];
}
