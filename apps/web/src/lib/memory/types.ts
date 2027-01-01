/**
 * What the ATOM memory service sends back. The service (Atom-Aham/atom_plugin,
 * `apps/mcp/src/memory/types.ts`) owns these shapes; this is a copy of the parts we show.
 */
export const NOTE_KINDS = ["goal", "decision", "preference", "assumption", "fact", "finding"] as const;
export type NoteKind = (typeof NOTE_KINDS)[number];

export type Person = { name: string; email: string };
export type ProjectRef = { id: string; name: string };

export type OwnedProject = ProjectRef & {
  is_about_me: boolean;
  goal: string | null;
  notes: { current: number; outdated: number; private: number };
  shared_with: Person[];
  /** Emails invited but not accepted yet. */
  invited: string[];
  updated_at: string;
};

export type SharedProject = ProjectRef & {
  owner: Person;
  goal: string | null;
  visible_notes: number;
  shared_at: string;
  updated_at: string;
};

export type ProjectList = {
  owned: OwnedProject[];
  shared_with_me: SharedProject[];
  /** Set when there are more: ask again with it as offset. */
  next_offset?: number;
};

export type Note = {
  id: string;
  project: ProjectRef;
  owner: Person;
  mine: boolean;
  kind: NoteKind;
  text: string;
  keywords: string[];
  topic: string | null;
  source: string | null;
  origin: "said" | "inferred";
  status: "current" | "outdated";
  depends_on: string[];
  replaces: string | null;
  replaced_by: string | null;
  /** Only on your own notes. */
  private?: boolean;
  updated_at: string;
};

export type NoteList = {
  notes: Note[];
  omitted: number;
  /** Where to read on, when there is more. */
  next_offset?: number;
};

/** One page of everything the person owns. */
export type ExportPage = {
  projects: unknown[];
  notes: unknown[];
  /** Only on the first page. */
  questions?: unknown[];
  next_offset?: number;
  /** The same on every page while nothing changes. */
  revision?: string;
};

/** An AI app, or this website, that is signed in to the account. */
export type ConnectedApp = {
  client_id: string;
  name: string | null;
  connected_at: string;
  last_active_at: string;
  /** The one asking: this website. */
  current: boolean;
};

export type Question = {
  id: string;
  project: ProjectRef;
  from: Person;
  to: Person;
  question: string;
  answer: string | null;
  created_at: string;
  answered_at: string | null;
  /** Whether the person who asked can still read the project. */
  has_access: boolean;
};

export type Inbox = {
  invites: { project: ProjectRef; from: Person; invited_at: string }[];
  questions_for_me: Question[];
  my_questions: Question[];
  recent_reads: { project: ProjectRef; reader: Person; read_at: string }[];
  /** Everything there is, beyond this page. Missing from a service older than paging. */
  totals?: { invites: number; questions_for_me: number; waiting_for_me: number; my_questions: number };
  next_offset?: number;
};

type NoteFields = {
  kind: NoteKind;
  text: string;
  topic?: string;
  source?: string;
  private?: boolean;
};

/** Every call the website may make: what goes in and what comes back. */
export type MemoryTools = {
  whoami: { input: Record<string, never>; output: { account: Person & { id: string } } };
  list_projects: { input: { offset?: number }; output: ProjectList };
  recall: {
    input: { project_id?: string; query?: string; include_outdated?: boolean; offset?: number };
    output: NoteList;
  };
  remember: {
    input: NoteFields & { project_id?: string; project_name?: string; origin: "said" };
    output: { saved: boolean; note: Note; replaced: Note[]; outdated_dependents: string[] };
  };
  update_note: {
    input: Partial<NoteFields> & {
      note_id: string;
      status?: Note["status"];
      move_to_project_id?: string;
      /** The updated_at that was edited, so a newer note isn't written over. */
      if_updated_at?: string;
    };
    output: { note: Note; outdated_dependents: string[] };
  };
  delete_note: { input: { note_id: string }; output: { deleted_id: string; outdated_dependents: string[] } };
  rename_project: { input: { project_id: string; name: string }; output: { project: ProjectRef } };
  delete_project: {
    input: { project_id: string; confirm_name: string };
    output: { deleted_project_id: string; deleted_notes: number };
  };
  export_notes: { input: { offset?: number; revision?: string }; output: ExportPage };
  share_project: {
    input: { project_id: string; email: string; action: "share" | "unshare" };
    output: { status: "invited" | "shared" | "unshared" | "not_shared"; notes: Note[]; omitted: number };
  };
  accept_project: { input: { project_id: string }; output: { project: ProjectRef } };
  leave_project: { input: { project_id: string }; output: { left_project_id: string } };
  inbox: { input: { offset?: number }; output: Inbox };
  ask: { input: { project_id: string; question: string }; output: { question: Question } };
  answer: {
    input: { question_id: string; answer: string; save_as_note?: boolean };
    output: { question: Question; saved_note_id: string | null };
  };
  delete_question: { input: { question_id: string }; output: { deleted_id: string } };
};

export type MemoryTool = keyof MemoryTools;

export const MEMORY_TOOLS: readonly MemoryTool[] = [
  "whoami",
  "list_projects",
  "recall",
  "remember",
  "update_note",
  "delete_note",
  "rename_project",
  "delete_project",
  "export_notes",
  "share_project",
  "accept_project",
  "leave_project",
  "inbox",
  "ask",
  "answer",
  "delete_question",
];

export function isMemoryTool(name: string): name is MemoryTool {
  return (MEMORY_TOOLS as readonly string[]).includes(name);
}
