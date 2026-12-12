/**
 * DRAFT: these shapes are a proposal and still need the team's agreement.
 *
 * They describe the data that the web app and the backend pass to each other.
 * All `created_at` and `retrieved_at` values are ISO 8601 strings in UTC.
 */

export type Conversation = {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
};

export type Message = {
  id: string;
  conversation_id: string;
  role: "user" | "atom";
  text: string;
  created_at: string;
};

/** To agree: the brief did not list the possible values for this one. */
export type AssumptionStatus = "assumed" | "confirmed" | "rejected";

export type Assumption = {
  id: string;
  text: string;
  status: AssumptionStatus;
};

/** What ATOM currently believes the user wants. `version` goes up on change. */
export type Understanding = {
  conversation_id: string;
  goal: string;
  decisions: string[];
  open_questions: string[];
  assumptions: Assumption[];
  version: number;
};

export type Plan = {
  id: string;
  conversation_id: string;
  understanding_version: number;
  status: "proposed" | "approved" | "superseded";
};

export type TaskStatus =
  | "queued"
  | "running"
  | "done"
  | "failed"
  | "cancelled"
  | "needs_input";

export type Task = {
  id: string;
  plan_id: string;
  title: string;
  instructions: string;
  /** Ids of tasks that must finish first. */
  depends_on: string[];
  /** Ids of assumptions this task relies on. */
  assumption_ids: string[];
  status: TaskStatus;
  agent_kind: string;
};

export type Evidence = {
  quote: string;
  source_url: string;
  retrieved_at: string;
};

export type FindingValidity = "current" | "stale" | "superseded";

export type Finding = {
  id: string;
  task_id: string;
  summary: string;
  evidence: Evidence[];
  assumption_ids: string[];
  validity: FindingValidity;
};

export type EventType =
  | "task.started"
  | "task.progress"
  | "task.needs_input"
  | "task.completed"
  | "task.failed"
  | "finding.created";

/** Named `Event` in the team brief. Import it by name to avoid the DOM `Event`. */
export type Event = {
  id: string;
  conversation_id: string;
  type: EventType;
  payload: Record<string, unknown>;
  created_at: string;
};
