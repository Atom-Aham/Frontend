"use client";

import { useState } from "react";
import Link from "next/link";
import { History, Lock, Pencil, RotateCcw, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { memory } from "@/lib/memory/client";
import type { Note } from "@/lib/memory/types";
import { projectPath } from "@/lib/paths";
import { cn } from "@/lib/utils";
import { useMemory } from "./memory-context";
import { NoteSheet } from "./note-sheet";
import { Confirm, Problem, useChange } from "./parts";

/** One saved note. Your own can be changed; someone else's can only be read. */
export function NoteCard({ note, showProject = false, onChanged }: {
  note: Note;
  showProject?: boolean;
  /** Reads the list this note is in again. */
  onChanged?: () => Promise<unknown>;
}) {
  const { reload } = useMemory();
  const [open, setOpen] = useState<"edit" | "delete" | null>(null);
  const { isBusy, problem, run } = useChange();
  const isOutdated = note.status === "outdated";
  const changed = () => Promise.all([onChanged?.(), reload()]);

  return (
    <li className={cn("rounded-2xl border bg-glass p-4 sm:px-5", isOutdated && "border-dashed")}>
      <p className={cn("leading-relaxed whitespace-pre-line wrap-anywhere", isOutdated && "text-muted-foreground")}>
        {note.text}
      </p>
      {note.source && (
        <p className="mt-1 text-sm text-muted-foreground wrap-anywhere">Source: {note.source}</p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-muted-foreground">
        {isOutdated && <Badge variant="outline">{note.replaced_by ? "Replaced" : "Out of date"}</Badge>}
        {note.topic && <Badge variant="secondary" className="max-w-full">{note.topic}</Badge>}
        {note.private && (
          <span className="inline-flex items-center gap-1">
            <Lock aria-hidden="true" className="size-3" /> Only you
          </span>
        )}
        {showProject && (
          <Link href={projectPath(note.project.id)} className="underline-offset-4 hover:text-foreground hover:underline">
            {note.project.name}
          </Link>
        )}
        <span>{note.origin === "said" ? (note.mine ? "You said this" : `${note.owner.name} said this`) : "Worked out by AI"}</span>
        <time dateTime={note.updated_at}>{formatDate(note.updated_at)}</time>
        {note.mine && (
          <span className="ml-auto flex gap-1">
            <Button variant="ghost" size="icon-lg" aria-label="Edit note" title="Edit" onClick={() => setOpen("edit")}>
              <Pencil aria-hidden="true" />
            </Button>
            {/* The service refuses to bring back a note that a newer one replaced. */}
            {!(isOutdated && note.replaced_by) && (
              <Button
                variant="ghost"
                size="icon-lg"
                disabled={isBusy}
                aria-label={isOutdated ? "Mark note as current" : "Mark note as out of date"}
                title={isOutdated ? "Mark as current" : "Mark as out of date"}
                onClick={() =>
                  void run(async () => {
                    await memory("update_note", { note_id: note.id, status: isOutdated ? "current" : "outdated" });
                    await changed();
                  })
                }
              >
                {isOutdated ? <RotateCcw aria-hidden="true" /> : <History aria-hidden="true" />}
              </Button>
            )}
            <Button variant="ghost" size="icon-lg" aria-label="Delete note" title="Delete" onClick={() => setOpen("delete")}>
              <Trash2 aria-hidden="true" />
            </Button>
          </span>
        )}
      </div>
      <Problem>{problem}</Problem>
      {note.mine && (
        <>
          <NoteSheet isOpen={open === "edit"} onClose={() => setOpen(null)} note={note} onSaved={onChanged} />
          <Confirm
            isOpen={open === "delete"}
            onClose={() => setOpen(null)}
            title="Delete this note?"
            text="It's gone for good, for every AI you use. Notes that depend on it are marked out of date."
            action="Delete"
            onConfirm={async () => {
              await memory("delete_note", { note_id: note.id });
              await changed();
            }}
          />
        </>
      )}
    </li>
  );
}
