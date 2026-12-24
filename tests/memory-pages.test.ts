import { expect, test } from "bun:test";
import { readAllNotes, readFullExport } from "../apps/web/src/lib/memory/pages";
import type { Note } from "../apps/web/src/lib/memory/types";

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
