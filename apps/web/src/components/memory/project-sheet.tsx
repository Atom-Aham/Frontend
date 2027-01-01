"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { memory } from "@/lib/memory/client";
import type { OwnedProject } from "@/lib/memory/types";
import { MEMORY_PATH } from "@/lib/paths";
import { useMemory } from "./memory-context";
import { Field, Problem, Sheet, useChange } from "./parts";

type Props = { onClose: () => void; project: OwnedProject };

/** Rename one of your projects, or delete it. */
export function ProjectSheet({ isOpen, ...props }: Props & { isOpen: boolean }) {
  return (
    <Sheet isOpen={isOpen} onClose={props.onClose} title={props.project.name}>
      <div className="space-y-6">
        <RenameForm {...props} />
        <DeleteForm {...props} />
      </div>
    </Sheet>
  );
}

function RenameForm({ onClose, project }: Props) {
  const { reload } = useMemory();
  const [name, setName] = useState(project.name);
  const { isBusy, problem, run } = useChange();
  const next = name.trim();
  return (
    <form
      data-unsaved={name !== project.name || undefined}
      className="space-y-3"
      onSubmit={async (event) => {
        event.preventDefault();
        const isRenamed = await run(async () => {
          await memory("rename_project", { project_id: project.id, name: next });
          await reload();
        });
        if (isRenamed) onClose();
      }}
    >
      <Field label="Name" hint={project.shared_with.length > 0 ? "People you share it with see the new name." : undefined}>
        {(id) => (
          <Input id={id} maxLength={120} value={name} onChange={(event) => setName(event.target.value)} className="h-10" />
        )}
      </Field>
      <Problem>{problem}</Problem>
      <div className="flex justify-end">
        <Button type="submit" className="h-10 px-4" disabled={isBusy || !next || next === project.name}>
          {isBusy ? "Saving…" : "Rename"}
        </Button>
      </div>
    </form>
  );
}

function DeleteForm({ project }: Props) {
  const router = useRouter();
  const { reload } = useMemory();
  const [typed, setTyped] = useState("");
  const { isBusy, problem, run } = useChange();
  const count = project.notes.current + project.notes.outdated;
  return (
    <form
      data-unsaved={typed ? true : undefined}
      className="space-y-3 border-t pt-5"
      onSubmit={(event) => {
        event.preventDefault();
        void run(async () => {
          await memory("delete_project", { project_id: project.id, confirm_name: typed.trim() });
          router.replace(MEMORY_PATH);
          await reload();
        });
      }}
    >
      <h3 className="text-sm font-medium">Delete this project</h3>
      <p className="text-sm text-muted-foreground">
        {count === 0 ? "It has no notes." : `Its ${count === 1 ? "note goes" : `${count} notes go`} for good, for every AI you use.`}
        {project.shared_with.length > 0 && " People you share it with lose access."}
        {count > 0 && " To keep a note, edit it and move it to another project first."}
      </p>
      <Field label="Type the project's name to delete it">
        {(id) => (
          <Input
            id={id}
            autoComplete="off"
            maxLength={120}
            placeholder={project.name}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            className="h-10"
          />
        )}
      </Field>
      <Problem>{problem}</Problem>
      <div className="flex justify-end">
        <Button type="submit" variant="destructive" className="h-10 px-4" disabled={isBusy || !typed.trim()}>
          {isBusy ? "Deleting…" : "Delete project"}
        </Button>
      </div>
    </form>
  );
}
