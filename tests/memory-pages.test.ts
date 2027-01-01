import { expect, test } from "bun:test";
import { readAllNotes, readAllProjects, readFullExport, readInbox } from "../apps/web/src/lib/memory/pages";
import type { Inbox, Note, OwnedProject, Question } from "../apps/web/src/lib/memory/types";

const note = (id: string) => ({ id }) as Note;
const ids = (notes: { id?: string }[] | unknown[]) => notes.map((item) => (item as Note).id);

test("reads every page of a project's notes", async () => {
  const offsets: number[] = [];
  const list = await readAllNotes(async (offset) => {
    offsets.push(offset);
    if (offset === 0) return { notes: [note("a"), note("b")], omitted: 1, next_offset: 2 };
    return { notes: [note("c")], omitted: 0 };
  });
  expect(offsets).toEqual([0, 2]);
  expect(ids(list.notes)).toEqual(["a", "b", "c"]);
  expect(list.omitted).toBe(0);
});

test("keeps a note once when it moved between pages", async () => {
  const list = await readAllNotes(async (offset) =>
    offset === 0 ? { notes: [note("a"), note("b")], omitted: 1, next_offset: 2 } : { notes: [note("b")], omitted: 0 },
  );
  expect(ids(list.notes)).toEqual(["a", "b"]);
});

test("stops when the service points back to the same page", async () => {
  let calls = 0;
  await readAllNotes(async () => {
    calls++;
    return { notes: [note("a")], omitted: 5, next_offset: 1 };
  });
  expect(calls).toBe(2);
});

test("joins every page of an export", async () => {
  const all = await readFullExport(async (offset) =>
    offset === 0
      ? { projects: [{ id: "p" }], notes: [note("a")], questions: [{ id: "q" }], next_offset: 1 }
      : { projects: [{ id: "p" }], notes: [note("b")] },
  );
  expect(ids(all.notes)).toEqual(["a", "b"]);
  expect(all.projects).toHaveLength(1);
  expect(all.questions).toHaveLength(1);
});

test("fails rather than hand over half an export", async () => {
  const stuck = async () => ({ projects: [], notes: [note("a")], next_offset: 1 });
  expect(readFullExport(stuck)).rejects.toThrow();
  const broken = async (offset: number) => {
    if (offset) throw new Error("service is down");
    return { projects: [], notes: [note("a")], next_offset: 1 };
  };
  expect(readFullExport(broken)).rejects.toThrow("service is down");
});

test("starts an export again when the notes change between pages", async () => {
  let round = 0;
  const all = await readFullExport(async (offset, revision) => {
    if (offset === 0) round++;
    else expect(revision).toBe(`r${round}`);
    const page = { projects: [], notes: [note(`${round}-${offset}`)], revision: `r${round}` };
    // The first round sees a change on its second page.
    if (offset === 1 && round === 1) return { ...page, revision: "newer" };
    return offset === 0 ? { ...page, next_offset: 1 } : page;
  });
  expect(ids(all.notes)).toEqual(["2-0", "2-1"]);
});

const project = (id: string) => ({ id }) as OwnedProject;

test("reads every page of projects and keeps each once", async () => {
  const list = await readAllProjects(async (offset) =>
    offset === 0
      ? { owned: [project("a")], shared_with_me: [], next_offset: 200 }
      : { owned: [project("a"), project("b")], shared_with_me: [] },
  );
  expect(list.owned.map((p) => p.id)).toEqual(["a", "b"]);
});

test("reads only the inbox pages asked for, and says when there are older ones", async () => {
  const offsets: number[] = [];
  const read = async (offset: number): Promise<Inbox> => {
    offsets.push(offset);
    const question = { id: `q${offset}` } as Question;
    return { invites: [], questions_for_me: [question], my_questions: [], recent_reads: [], next_offset: offset + 50 };
  };
  const inbox = await readInbox(read, 2);
  expect(offsets).toEqual([0, 50]);
  expect(inbox.questions_for_me.map((q) => q.id)).toEqual(["q0", "q50"]);
  expect(inbox.next_offset).toBe(100);
});
