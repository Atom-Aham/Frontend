import type { ExportPage, NoteList } from "./types";

// A service that keeps saying "there is more" must not keep the page busy for ever.
const MAX_PAGES = 100;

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

/** Joins every page of an export. Half an export would look whole, so it fails instead. */
export async function readFullExport(
  read: (offset: number) => Promise<ExportPage>,
): Promise<Required<Omit<ExportPage, "next_offset">>> {
  const first = await read(0);
  const notes = [...first.notes];
  let next = first.next_offset;
  for (let page = 1; next; page++) {
    const more = await read(next);
    notes.push(...more.notes);
    if (page >= MAX_PAGES * 10 || (more.next_offset && more.next_offset <= next)) {
      throw new Error("The export did not come to an end");
    }
    next = more.next_offset;
  }
  return { projects: first.projects, notes, questions: first.questions ?? [] };
}
