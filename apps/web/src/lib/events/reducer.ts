import type { Event, Finding, Task, TaskStatus, Understanding } from "@atom/contracts";
import type { ConversationDetail } from "@/mocks";

export type Activity = { id: string; text: string; created_at: string; isLive: boolean };

export type ConversationState = {
  tasks: Task[];
  findings: Finding[];
  understanding: Understanding | null;
  /** The newest progress note, question or failure reason, by task id. */
  notes: Record<string, string>;
  /** Newest first. */
  activity: Activity[];
  /** How many updates of each kind have arrived, for the "new" counts. */
  updates: { work: number; findings: number; understood: number };
  seenEventIds: string[];
};

export function createState(detail: ConversationDetail): ConversationState {
  const updates = { work: 0, findings: 0, understood: 0 };
  const saved = detail.history.reduce<ConversationState>(applyEvent, {
    tasks: detail.tasks,
    findings: detail.findings,
    understanding: detail.understanding,
    notes: {},
    activity: [],
    updates,
    seenEventIds: [],
  });
  // Saved updates aren't news, so they don't count as "new".
  return {
    ...saved,
    updates,
    activity: saved.activity.map((item) => ({ ...item, isLive: false })),
  };
}

/** Turns one live update into the new state of the conversation. */
export function applyEvent(state: ConversationState, event: Event): ConversationState {
  // The same update can arrive twice after a reconnect.
  if (state.seenEventIds.includes(event.id)) return state;
  const next = { ...state, seenEventIds: [...state.seenEventIds, event.id] };

  switch (event.type) {
    case "task.started": {
      const { task_id, task } = event.payload;
      const isNew = task !== undefined && !next.tasks.some((known) => known.id === task_id);
      const withTask = isNew ? { ...next, tasks: [...next.tasks, task] } : next;
      return updateTask(withTask, event, task_id, "running", "", "Started");
    }
    case "task.progress": {
      const { task_id, note, status = "running" } = event.payload;
      return updateTask(next, event, task_id, status, note, note);
    }
    case "task.needs_input": {
      const { task_id, question } = event.payload;
      return updateTask(next, event, task_id, "needs_input", question, `Asked you: ${question}`);
    }
    case "task.completed":
      return updateTask(next, event, event.payload.task_id, "done", "", "Done");
    case "task.failed": {
      const { task_id, reason } = event.payload;
      return updateTask(next, event, task_id, "failed", reason, `Failed. ${reason}`);
    }
    case "understanding.updated":
      return {
        ...next,
        understanding: event.payload.understanding,
        activity: [toActivity(event, event.payload.change), ...next.activity],
        updates: { ...next.updates, understood: next.updates.understood + 1 },
      };
    case "finding.created": {
      const { finding } = event.payload;
      const isKnown = next.findings.some((known) => known.id === finding.id);
      return {
        ...next,
        findings: isKnown
          ? next.findings.map((known) => (known.id === finding.id ? finding : known))
          : [finding, ...next.findings],
        activity: [
          toActivity(event, `${findingChange(finding, isKnown)}: ${finding.summary}`),
          ...next.activity,
        ],
        updates: { ...next.updates, findings: next.updates.findings + 1 },
      };
    }
  }
}

function findingChange(finding: Finding, isKnown: boolean): string {
  if (finding.validity !== "current") return "Finding out of date";
  return isKnown ? "Finding updated" : "New finding";
}

function updateTask(
  state: ConversationState,
  event: Event,
  taskId: string,
  status: TaskStatus,
  note: string,
  change: string,
): ConversationState {
  const title = state.tasks.find((task) => task.id === taskId)?.title ?? "Task";
  return {
    ...state,
    tasks: state.tasks.map((task) => (task.id === taskId ? { ...task, status } : task)),
    notes: { ...state.notes, [taskId]: note },
    activity: [toActivity(event, `${title}: ${change}`), ...state.activity],
    updates: { ...state.updates, work: state.updates.work + 1 },
  };
}

function toActivity(event: Event, text: string): Activity {
  return { id: event.id, text, created_at: event.created_at, isLive: true };
}
