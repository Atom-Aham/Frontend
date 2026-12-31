"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MessageCircleQuestion, Plus, Settings, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { loadNotes, memory, messageOf } from "@/lib/memory/client";
import { NOTE_KINDS, type NoteList, type OwnedProject, type SharedProject } from "@/lib/memory/types";
import { INBOX_PATH, MEMORY_PATH } from "@/lib/paths";
import { kindNames } from "./kinds";
import { useMemory } from "./memory-context";
import { NoteCard } from "./note-card";
import { NoteSheet } from "./note-sheet";
import { Confirm, Empty, LoadFailed, Loading, PageHeader, Problem, SectionTitle, Sheet, useChange } from "./parts";
import { ProjectSheet } from "./project-sheet";
import { ShareSheet } from "./share-sheet";

/** One of your own projects: read, change and share it. */
export function OwnProjectPage({ project }: { project: OwnedProject }) {
  const [open, setOpen] = useState<"note" | "share" | "settings" | null>(null);
  const notes = useNotes(project.id, project.updated_at);
  const people = project.shared_with.length;

  return (
    <div className="space-y-8">
      <PageHeader
        label={project.is_about_me ? "About you" : "Your project"}
        title={project.name}
        text={
          <>
            {project.is_about_me && "How you like to work. Every AI you connect reads this first. "}
            {people > 0 ? `Shared with ${people === 1 ? project.shared_with[0].name : `${people} people`}.` : "Only you can see this."}
          </>
        }
      >
        {!project.is_about_me && (
          <Button
            variant="outline"
            size="icon-lg"
            className="size-10"
            aria-label="Rename or delete project"
            title="Rename or delete"
            onClick={() => setOpen("settings")}
          >
            <Settings aria-hidden="true" />
          </Button>
        )}
        <Button variant="outline" className="h-10 px-4" onClick={() => setOpen("share")}>
          <Share2 aria-hidden="true" /> Share
        </Button>
        <Button className="h-10 px-4" onClick={() => setOpen("note")}>
          <Plus aria-hidden="true" /> New note
        </Button>
      </PageHeader>
      <Notes {...notes} emptyText="Write the first note, or tell a connected AI about it." />
      <NoteSheet isOpen={open === "note"} onClose={() => setOpen(null)} projectId={project.id} onSaved={notes.reload} />
      <ShareSheet
        isOpen={open === "share"}
        onClose={() => setOpen(null)}
        project={project}
        hiddenCount={project.notes.private}
      />
      <ProjectSheet isOpen={open === "settings"} onClose={() => setOpen(null)} project={project} />
    </div>
  );
}

/** Someone else's project: read it, ask about it, or leave. */
export function SharedProjectPage({ project }: { project: SharedProject }) {
  const router = useRouter();
  const { reload } = useMemory();
  const [open, setOpen] = useState<"ask" | "leave" | null>(null);
  const [question, setQuestion] = useState("");
  const { isBusy, problem, run } = useChange();
  const notes = useNotes(project.id, project.updated_at);

  return (
    <div className="space-y-8">
      <PageHeader
        label="Shared with you"
        title={project.name}
        text={`From ${project.owner.name} (${project.owner.email}). You can read it, and they can see when you did.`}
      >
        <Button variant="outline" className="h-10 px-4" onClick={() => setOpen("leave")}>
          Leave
        </Button>
        <Button className="h-10 px-4" onClick={() => setOpen("ask")}>
          <MessageCircleQuestion aria-hidden="true" /> Ask {project.owner.name}
        </Button>
      </PageHeader>
      <Notes {...notes} emptyText={`${project.owner.name} hasn't saved anything you can see.`} />

      <Sheet
        isOpen={open === "ask"}
        onClose={() => setOpen(null)}
        title={`Ask ${project.owner.name}`}
        text="The answer shows up in your inbox."
      >
        <form
          data-unsaved={question.trim() ? true : undefined}
          className="space-y-4"
          onSubmit={async (event) => {
            event.preventDefault();
            const isSent = await run(async () => {
              await memory("ask", { project_id: project.id, question: question.trim() });
              await reload();
            });
            if (isSent) router.push(INBOX_PATH);
          }}
        >
          <Textarea
            aria-label="Your question"
            placeholder="One clear question that makes sense on its own"
            maxLength={1000}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            className="min-h-24"
          />
          <Problem>{problem}</Problem>
          <div className="flex justify-end">
            <Button type="submit" className="h-10 px-4" disabled={isBusy || !question.trim()}>
              {isBusy ? "Sending…" : "Send question"}
            </Button>
          </div>
        </form>
      </Sheet>
      <Confirm
        isOpen={open === "leave"}
        onClose={() => setOpen(null)}
        title={`Leave ${project.name}?`}
        text={`You and your AI apps can't read it any more. Only ${project.owner.name} can invite you again.`}
        action="Leave"
        onConfirm={async () => {
          await memory("leave_project", { project_id: project.id });
          router.replace(MEMORY_PATH);
          await reload();
        }}
      />
    </div>
  );
}

/** A project's notes, read again when the project has changed somewhere else. */
function useNotes(projectId: string, updatedAt: string) {
  const [list, setList] = useState<NoteList | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const mine = ++latest.current;
    try {
      const next = await loadNotes(projectId);
      if (mine !== latest.current) return;
      setList(next);
      setProblem(null);
    } catch (error) {
      if (mine === latest.current) setProblem(messageOf(error));
    }
  }, [projectId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sets state only after the answer
    void reload();
  }, [reload, updatedAt]);

  return { list, problem, reload };
}

function Notes({ list, problem, reload, emptyText }: ReturnType<typeof useNotes> & { emptyText: string }) {
  const [filter, setFilter] = useState("");
  const [showOld, setShowOld] = useState(false);

  if (problem) return <LoadFailed message={problem} onRetry={() => void reload()} />;
  if (!list) return <Loading />;
  if (list.notes.length === 0) return <Empty title="Nothing saved here yet" text={emptyText} />;

  const oldCount = list.notes.filter(({ status }) => status === "outdated").length;
  const words = filter.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const shown = list.notes.filter((note) => {
    if (!showOld && note.status === "outdated") return false;
    const all = [note.text, note.topic, note.source, ...note.keywords].join(" ").toLowerCase();
    return words.every((word) => all.includes(word));
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Input
          type="search"
          aria-label="Filter these notes"
          placeholder="Filter these notes"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="h-10 flex-1 basis-56"
        />
        {oldCount > 0 && (
          <label className="flex min-h-10 items-center gap-2 text-sm text-muted-foreground">
            <input
              type="checkbox"
              checked={showOld}
              onChange={(event) => setShowOld(event.target.checked)}
              className="size-4 accent-primary"
            />
            Show {oldCount} out of date
          </label>
        )}
      </div>
      {shown.length === 0 && (
        <p className="text-muted-foreground">
          {words.length > 0 ? "No note here has those words." : "Every note here is out of date."}
        </p>
      )}
      {NOTE_KINDS.map((kind) => {
        const notes = shown.filter((note) => note.kind === kind);
        return (
          notes.length > 0 && (
            <section key={kind}>
              <SectionTitle count={notes.length}>{kindNames[kind].many}</SectionTitle>
              <ul className="space-y-3">
                {notes.map((note) => (
                  <NoteCard key={note.id} note={note} onChanged={reload} />
                ))}
              </ul>
            </section>
          )
        );
      })}
      {list.omitted > 0 && (
        <p className="text-sm text-muted-foreground">
          {list.omitted} more notes don&apos;t fit on this page. Search for them on the Overview.
        </p>
      )}
    </div>
  );
}
