"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/format";
import { memory } from "@/lib/memory/client";
import type { NoteList, ProjectList } from "@/lib/memory/types";
import { CONNECT_PATH, projectPath } from "@/lib/paths";
import { cn } from "@/lib/utils";
import { NoteCard } from "./note-card";
import { NoteSheet } from "./note-sheet";
import { Empty, PageHeader, Problem, SectionTitle, useChange } from "./parts";

const card =
  "group flex h-full flex-col rounded-2xl border bg-glass p-5 transition duration-300 hover:border-foreground/30 motion-safe:hover:-translate-y-1";

/** Every project at a glance, and a search through all of your own notes. */
export function OverviewPage({ projects }: { projects: ProjectList }) {
  const [isAdding, setIsAdding] = useState(false);
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<(NoteList & { query: string }) | null>(null);
  const { isBusy, problem, run } = useChange();
  const { owned, shared_with_me: shared } = projects;
  const isEmpty = shared.length === 0 && owned.every(({ notes }) => notes.current + notes.outdated === 0);

  function search() {
    const words = query.trim();
    if (!words) return setFound(null);
    void run(async () => setFound({ ...(await memory("recall", { query: words })), query: words }));
  }

  return (
    <div className="space-y-10">
      <PageHeader
        label="Your memory"
        title="What your AI knows"
        text="Everything your AI apps saved about you and your projects. Change or delete any of it."
      >
        <Button className="h-10 px-4" onClick={() => setIsAdding(true)}>
          <Plus aria-hidden="true" /> New note
        </Button>
      </PageHeader>

      {isEmpty ? (
        <Empty
          title="Nothing saved yet"
          text="Connect an AI app and it saves what matters as you work. Or write the first note yourself."
        >
          <Link href={CONNECT_PATH} className={cn(buttonVariants(), "h-10 px-4")}>
            Connect an AI
          </Link>
        </Empty>
      ) : (
        <form
          role="search"
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            search();
          }}
        >
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                maxLength={200}
                aria-label="Search your notes"
                placeholder="Search your notes"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  if (!event.target.value) setFound(null);
                }}
                className="h-11 pl-9"
              />
            </div>
            <Button type="submit" variant="outline" className="h-11 px-4" disabled={isBusy || !query.trim()}>
              {isBusy ? "Searching…" : "Search"}
            </Button>
          </div>
          <Problem>{problem}</Problem>
        </form>
      )}

      {found && (
        <section aria-live="polite">
          <SectionTitle count={found.notes.length + found.omitted}>Notes for “{found.query}”</SectionTitle>
          {found.notes.length === 0 && (
            <p className="text-muted-foreground">
              None of your own notes has those words. Try fewer or other words
              {shared.length > 0 ? ", or open a project shared with you" : ""}.
            </p>
          )}
          <ul className="space-y-3">
            {found.notes.map((note) => (
              <NoteCard key={note.id} note={note} showProject onChanged={async () => search()} />
            ))}
          </ul>
          {found.omitted > 0 && (
            <p className="mt-3 text-sm text-muted-foreground">
              {found.omitted} more didn&apos;t fit. Add a word to narrow it down.
            </p>
          )}
        </section>
      )}

      <section>
        <SectionTitle count={owned.length}>Your projects</SectionTitle>
        <ul className="grid gap-3 sm:grid-cols-2">
          {owned.map((project) => (
            <li key={project.id}>
              <Link href={projectPath(project.id)} className={card}>
                <span className="font-medium wrap-anywhere">{project.name}</span>
                <span className="mt-1 mb-5 line-clamp-2 text-sm text-muted-foreground wrap-anywhere">
                  {project.goal ?? (project.is_about_me ? "How you like to work, for every AI you use." : "No goal saved yet.")}
                </span>
                <span className="mt-auto flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                  <span>{countNotes(project.notes.current)}</span>
                  {project.shared_with.length > 0 && <span>Shared with {project.shared_with.length}</span>}
                  <span className="ml-auto">{formatDate(project.updated_at)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {shared.length > 0 && (
        <section>
          <SectionTitle count={shared.length}>Shared with you</SectionTitle>
          <ul className="grid gap-3 sm:grid-cols-2">
            {shared.map((project) => (
              <li key={project.id}>
                <Link href={projectPath(project.id)} className={card}>
                  <span className="font-medium wrap-anywhere">{project.name}</span>
                  <span className="mt-1 mb-5 line-clamp-2 text-sm text-muted-foreground wrap-anywhere">
                    {project.goal ?? "No goal saved yet."}
                  </span>
                  <span className="mt-auto flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                    <span>{countNotes(project.visible_notes)}</span>
                    <span>From {project.owner.name}</span>
                    <span className="ml-auto">{formatDate(project.updated_at)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <NoteSheet isOpen={isAdding} onClose={() => setIsAdding(false)} />
    </div>
  );
}

const countNotes = (count: number) => (count === 1 ? "1 note" : `${count} notes`);
