"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { memory } from "@/lib/memory/client";
import type { OwnedProject } from "@/lib/memory/types";
import { useMemory } from "./memory-context";
import { Problem, Sheet, useChange } from "./parts";

/** Who can read a project. Invite someone, or stop sharing. */
export function ShareSheet({ isOpen, onClose, project, hiddenCount }: {
  isOpen: boolean;
  onClose: () => void;
  project: OwnedProject;
  hiddenCount: number;
}) {
  const { reload } = useMemory();
  const [email, setEmail] = useState("");
  const [invited, setInvited] = useState<string | null>(null);
  const { isBusy, problem, run } = useChange();

  const change = (address: string, action: "share" | "unshare") =>
    run(async () => {
      setInvited(null);
      await memory("share_project", { project_id: project.id, email: address, action });
      await reload();
    });

  const people = [
    ...project.shared_with.map((person) => ({ email: person.email, name: person.name, state: "Can read" })),
    ...project.invited.map((address) => ({ email: address, name: address, state: "Invited" })),
  ];

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title={`Share ${project.name}`}
      text={`They and their AI can read every note in it, including ones you add later. ${
        hiddenCount > 0
          ? `Your ${hiddenCount === 1 ? "1 private note stays" : `${hiddenCount} private notes stay`} hidden.`
          : "Notes marked “Only for me” stay hidden."
      }`}
    >
      <form
        data-unsaved={email.trim() ? true : undefined}
        className="flex gap-2"
        onSubmit={async (event) => {
          event.preventDefault();
          const address = email.trim();
          if (await change(address, "share")) {
            setInvited(address);
            setEmail("");
          }
        }}
      >
        <Input
          type="email"
          required
          maxLength={320}
          aria-label="Their ATOM email"
          placeholder="Their ATOM email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="h-10"
        />
        <Button type="submit" className="h-10 px-4" disabled={isBusy || !email.trim()}>
          Invite
        </Button>
      </form>
      <div className="mt-2 space-y-2" aria-live="polite">
        <Problem>{problem}</Problem>
        {invited && (
          <p className="text-sm text-muted-foreground wrap-anywhere">
            Invited {invited}. No email is sent, so tell them to look in their ATOM inbox. If they don&apos;t have an
            account yet, invite them again after they sign up.
          </p>
        )}
      </div>
      {people.length > 0 && (
        <ul className="mt-4 divide-y">
          {people.map((person) => (
            <li key={person.email} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm">{person.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {person.state}
                  {person.name !== person.email && ` · ${person.email}`}
                </p>
              </div>
              <Button
                variant="ghost"
                className="h-10 px-3 text-muted-foreground"
                disabled={isBusy}
                aria-label={`${person.state === "Invited" ? "Cancel the invitation for" : "Stop sharing with"} ${person.name}`}
                onClick={() => void change(person.email, "unshare")}
              >
                {person.state === "Invited" ? "Cancel" : "Stop sharing"}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}
