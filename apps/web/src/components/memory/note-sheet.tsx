"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { memory } from "@/lib/memory/client";
import { NOTE_KINDS, type Note, type NoteKind } from "@/lib/memory/types";
import { cn } from "@/lib/utils";
import { kindNames } from "./kinds";
import { useMemory } from "./memory-context";
import { Field, Problem, Sheet, useChange } from "./parts";

type Props = {
  onClose: () => void;
  /** Fills in the form and changes this note. Without it, a new note is written. */
  note?: Note;
  /** The project a new note goes to. Without it, the person picks one. */
  projectId?: string;
  onSaved?: () => Promise<unknown>;
};

/** Write a note, or change one. */
export function NoteSheet({ isOpen, ...props }: Props & { isOpen: boolean }) {
  const { reload } = useMemory();
  // After a refused save the note may be newer than the form, so closing reads it again.
  const isStale = useRef(false);
  const close = () => {
    if (isStale.current) {
      isStale.current = false;
      void Promise.all([props.onSaved?.(), reload()]);
    }
    props.onClose();
  };
  return (
    <Sheet
      isOpen={isOpen}
      onClose={close}
      title={props.note ? "Edit note" : "New note"}
      text={
        props.note
          ? "Changing the words marks notes that depend on it out of date."
          : "Your AI apps read this the next time you use them."
      }
    >
      {/* Only there while open, so it always starts with the saved words. */}
      <NoteForm {...props} onClose={close} onRefused={() => (isStale.current = true)} />
    </Sheet>
  );
}

const NEW_PROJECT = "new";

function NoteForm({ onClose, note: latest, projectId, onSaved, onRefused }: Props & { onRefused: () => void }) {
  const { projects, reload } = useMemory();
  // The words as they were when the form opened. Changes are measured against these, and the
  // service refuses them if someone else changed the note since.
  const [note] = useState(latest);
  const owned = projects?.owned ?? [];
  const [kind, setKind] = useState<NoteKind>(note?.kind ?? "fact");
  const [text, setText] = useState(note?.text ?? "");
  const [topic, setTopic] = useState(note?.topic ?? "");
  const [source, setSource] = useState(note?.source ?? "");
  const [isPrivate, setIsPrivate] = useState(note?.private ?? false);
  const [project, setProject] = useState(note?.project.id ?? projectId ?? owned[0]?.id ?? NEW_PROJECT);
  const [projectName, setProjectName] = useState("");
  const { isBusy, problem, setProblem, run } = useChange();

  const target = owned.find(({ id }) => id === project);
  const readers = target ? target.shared_with.length + target.invited.length : 0;
  const isMoving = note !== undefined && project !== note.project.id;

  // The service can change a topic or a source, but not remove one.
  const removed = note && ((note.topic && !topic.trim() && "topic") || (note.source && !source.trim() && "source"));
  const isMissing =
    !text.trim() || (kind === "finding" && !source.trim()) || (!note && project === NEW_PROJECT && !projectName.trim());

  const fields = {
    kind,
    text: text.trim(),
    private: isPrivate,
    ...(topic.trim() ? { topic: topic.trim() } : {}),
    ...(source.trim() ? { source: source.trim() } : {}),
  };
  // Only what was changed is sent: unchanged words would mark dependent notes out of date.
  const changes = note && {
    ...(kind !== note.kind ? { kind } : {}),
    ...(text.trim() !== note.text.trim() ? { text: text.trim() } : {}),
    ...(isPrivate !== (note.private ?? false) ? { private: isPrivate } : {}),
    ...(fields.topic && fields.topic !== note.topic ? { topic: fields.topic } : {}),
    ...(fields.source && fields.source !== note.source ? { source: fields.source } : {}),
    ...(isMoving ? { move_to_project_id: project } : {}),
  };
  const isDirty = changes
    ? Object.keys(changes).length > 0 || Boolean(removed)
    : Boolean(text.trim() || topic.trim() || source.trim() || projectName.trim());

  async function save() {
    if (removed) return setProblem(`A saved ${removed} can be changed but not removed.`);
    if (note && !isDirty) return onClose();
    const isSaved = await run(async () => {
      if (note) {
        await memory("update_note", { note_id: note.id, if_updated_at: note.updated_at, ...changes });
      } else {
        await memory("remember", {
          ...fields,
          origin: "said",
          ...(project === NEW_PROJECT ? { project_name: projectName.trim() } : { project_id: project }),
        });
      }
      await Promise.all([onSaved?.(), reload()]);
    });
    if (isSaved) onClose();
    else if (note) onRefused();
  }

  return (
    <form
      data-unsaved={isDirty || undefined}
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      {(note || !projectId) && (
        <Field label="Project">
          {(id) => (
            <>
              <select
                id={id}
                value={project}
                onChange={(event) => setProject(event.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-popover px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {owned.map(({ id: value, name }) => (
                  <option key={value} value={value}>
                    {name}
                  </option>
                ))}
                {!note && <option value={NEW_PROJECT}>New project…</option>}
              </select>
              {project === NEW_PROJECT && (
                <Input
                  aria-label="Name of the new project"
                  placeholder="Name of the new project"
                  maxLength={120}
                  value={projectName}
                  onChange={(event) => setProjectName(event.target.value)}
                  className="mt-2 h-10"
                />
              )}
              {isMoving && readers > 0 && !isPrivate && (
                <p className="mt-1 text-xs text-muted-foreground">
                  {readers === 1 ? "The person" : `The ${readers} people`} this project is shared with will see the note.
                </p>
              )}
            </>
          )}
        </Field>
      )}
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">What kind of note?</legend>
        <div className="flex flex-wrap gap-1.5">
          {NOTE_KINDS.map((value) => (
            <label
              key={value}
              className={cn(
                "cursor-pointer rounded-full border px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                kind === value && "border-foreground/40 bg-foreground/10 text-foreground",
              )}
            >
              <input
                type="radio"
                name="kind"
                className="sr-only"
                checked={kind === value}
                onChange={() => setKind(value)}
              />
              {kindNames[value].one}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Note">
        {(id) => (
          <Textarea
            id={id}
            maxLength={2000}
            placeholder="One thing, in a sentence that makes sense on its own"
            value={text}
            onChange={(event) => setText(event.target.value)}
            className="min-h-24"
          />
        )}
      </Field>
      <Field label="Topic" hint="Optional. A new note of the same kind on the same topic replaces the old one.">
        {(id) => (
          <Input
            id={id}
            maxLength={60}
            placeholder="For example: database"
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
            className="h-10"
          />
        )}
      </Field>
      <Field label="Source" hint={kind === "finding" ? "A finding needs one." : "Optional."}>
        {(id) => (
          <Input
            id={id}
            maxLength={500}
            placeholder="Where it comes from"
            value={source}
            onChange={(event) => setSource(event.target.value)}
            className="h-10"
          />
        )}
      </Field>
      <label className="flex items-start gap-2.5 text-sm">
        <input
          type="checkbox"
          checked={isPrivate}
          onChange={(event) => setIsPrivate(event.target.checked)}
          className="mt-0.5 size-4 accent-primary"
        />
        <span>
          Only for me
          <span className="block text-muted-foreground">Never shown to people you share the project with.</span>
        </span>
      </label>
      <Problem>{problem}</Problem>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" className="h-10 px-4" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" className="h-10 px-4" disabled={isBusy || isMissing}>
          {isBusy ? "Saving…" : "Save"}
        </Button>
      </div>
    </form>
  );
}
