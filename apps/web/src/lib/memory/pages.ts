import type { ExportPage, Inbox, NoteList, ProjectList } from "./types";

// A service that keeps saying "there is more" must not keep the page busy for ever.
const MAX_PAGES = 100;

const byId = <T>(all: T[], id: (item: T) => string) => [...new Map(all.map((item) => [id(item), item])).values()];

/** Both project lists, whole. A project that moved between pages is kept once. */
export async function readAllProjects(read: (offset: number) => Promise<ProjectList>): Promise<ProjectList> {
  let { owned, shared_with_me: shared, next_offset: offset } = await read(0);
  for (let page = 1; offset && page < MAX_PAGES; page++) {
    const next = await read(offset);
    owned = [...owned, ...next.owned];
    shared = [...shared, ...next.shared_with_me];
    offset = next.next_offset && next.next_offset > offset ? next.next_offset : undefined;
  }
  return { owned: byId(owned, (p) => p.id), shared_with_me: byId(shared, (p) => p.id) };
}

/** The first `pages` pages of the inbox, as one. `next_offset` stays while there are older ones. */
export async function readInbox(read: (offset: number) => Promise<Inbox>, pages: number): Promise<Inbox> {
  let inbox = await read(0);
  for (let page = 1; page < pages && inbox.next_offset; page++) {
    const more = await read(inbox.next_offset);
    inbox = {
      ...inbox,
      invites: byId([...inbox.invites, ...more.invites], (i) => i.project.id),
      questions_for_me: byId([...inbox.questions_for_me, ...more.questions_for_me], (q) => q.id),
      my_questions: byId([...inbox.my_questions, ...more.my_questions], (q) => q.id),
      totals: more.totals,
      next_offset: more.next_offset,
    };
  }
  return inbox;
}

/** Reads page after page until nothing is left. A note that moved between pages is kept once. */
export async function readAllNotes(read: (offset: number) => Promise<NoteList>): Promise<NoteList> {
  const notes = new Map<string, NoteList["notes"][number]>();
  let offset = 0;
  let omitted = 0;
  for (let page = 0; page < MAX_PAGES; page++) {
    const next = await read(offset);
    for (const note of next.notes) notes.set(note.id, note);
    omitted = next.omitted;
    if (!next.next_offset || next.next_offset <= offset) break;
    offset = next.next_offset;
  }
  return { notes: [...notes.values()], omitted };
}

type FullExport = { projects: unknown[]; notes: unknown[]; questions: unknown[] };
type ReadExport = (offset: number, revision?: string) => Promise<ExportPage>;

/**
 * Joins every page of an export. Half an export would look whole, so it fails instead.
 * Notes that change between pages start it again, a few times.
 */
export async function readFullExport(read: ReadExport): Promise<FullExport> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await readExportOnce(read);
    } catch (error) {
      if (attempt === 3) throw error;
    }
  }
}

async function readExportOnce(read: ReadExport): Promise<FullExport> {
  const first = await read(0);
  const notes = [...first.notes];
  let next = first.next_offset;
  for (let page = 1; next; page++) {
    const more = await read(next, first.revision);
    if (more.revision !== first.revision) throw new Error("The notes changed during the export");
    notes.push(...more.notes);
    if (page >= MAX_PAGES * 10 || (more.next_offset && more.next_offset <= next)) {
      throw new Error("The export did not come to an end");
    }
    next = more.next_offset;
  }
  return { projects: first.projects, notes, questions: first.questions ?? [] };
}
