"use client";

import { useCallback, useEffect, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/format";
import { account as calls, exportEverything, messageOf } from "@/lib/memory/client";
import type { ConnectedApp } from "@/lib/memory/types";
import { useMemory } from "./memory-context";
import { Field, LoadFailed, Loading, PageHeader, Panel, Problem, SectionTitle, Sheet, useChange } from "./parts";

/** Who you are to ATOM, which apps can read your memory, and how to take it all with you. */
export function AccountPage() {
  const { account } = useMemory();
  return (
    <div className="space-y-10">
      <PageHeader label="Your account" title={account?.name ?? ""} text={account?.email} />
      <Apps />
      <Password />
      <Export />
      <DeleteAccount />
    </div>
  );
}

function Apps() {
  const [apps, setApps] = useState<ConnectedApp[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<ConnectedApp | null>(null);

  const load = useCallback(async () => {
    try {
      setApps((await calls.apps()).apps);
      setProblem(null);
    } catch (error) {
      setProblem(messageOf(error));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sets state only after the answer
    void load();
  }, [load]);

  return (
    <section>
      <SectionTitle count={apps?.length}>Signed-in apps</SectionTitle>
      {problem ? (
        <LoadFailed message={problem} onRetry={() => void load()} />
      ) : !apps ? (
        <Loading />
      ) : (
        <Panel className="py-1">
          <ul className="divide-y">
            {apps.map((app) => (
              <li key={app.client_id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{appName(app)}</p>
                  <p className="text-xs text-muted-foreground">
                    {app.current ? "This browser" : `Last active ${formatDate(app.last_active_at)}`}
                  </p>
                </div>
                {!app.current && (
                  <Button
                    variant="outline"
                    className="h-10 px-3"
                    aria-label={`Disconnect ${appName(app)}`}
                    onClick={() => setLeaving(app)}
                  >
                    Disconnect
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <Sheet
        isOpen={leaving !== null}
        onClose={() => setLeaving(null)}
        title={`Disconnect ${leaving ? appName(leaving) : "this app"}?`}
        text="It can't read or save your notes until you sign in from it again. The notes it saved stay."
      >
        {leaving && (
          <PasswordToConfirm
            action="Disconnect"
            busy="Disconnecting…"
            onConfirm={async (password) => {
              await calls.disconnect(leaving.client_id, password);
              setLeaving(null);
              await load();
            }}
          />
        )}
      </Sheet>
    </section>
  );
}

const appName = (app: ConnectedApp) => app.name ?? "Unnamed app";

function Password() {
  const [isOpen, setIsOpen] = useState(false);
  const [isChanged, setIsChanged] = useState(false);
  return (
    <section>
      <SectionTitle>Password</SectionTitle>
      <Panel className="flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="text-sm text-muted-foreground">
          {isChanged
            ? "Password changed. Every other app was signed out."
            : "Changing it signs out every app except this browser."}
        </p>
        <Button
          variant="outline"
          className="h-10 px-4"
          onClick={() => {
            setIsChanged(false);
            setIsOpen(true);
          }}
        >
          Change password
        </Button>
      </Panel>
      <Sheet
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Change password"
        text="Your AI apps are signed out. Sign in from them again with the new password."
      >
        <PasswordForm
          onChanged={() => {
            setIsOpen(false);
            setIsChanged(true);
          }}
        />
      </Sheet>
    </section>
  );
}

function PasswordForm({ onChanged }: { onChanged: () => void }) {
  const { account } = useMemory();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const { isBusy, problem, setProblem, run } = useChange();
  return (
    <form
      data-unsaved={current || next || again ? true : undefined}
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        if (next !== again) return setProblem("The two new passwords don't match.");
        if (await run(() => calls.changePassword(current, next))) onChanged();
      }}
    >
      {/* So a password manager knows which account to update. */}
      <input type="email" autoComplete="username" value={account?.email ?? ""} readOnly hidden />
      <Field label="Current password">
        {(id) => (
          <Input
            id={id}
            type="password"
            autoComplete="current-password"
            required
            maxLength={128}
            value={current}
            onChange={(event) => setCurrent(event.target.value)}
            className="h-10"
          />
        )}
      </Field>
      <Field label="New password" hint="At least 8 characters.">
        {(id) => (
          <Input
            id={id}
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={128}
            value={next}
            onChange={(event) => setNext(event.target.value)}
            className="h-10"
          />
        )}
      </Field>
      <Field label="New password again">
        {(id) => (
          <Input
            id={id}
            type="password"
            autoComplete="new-password"
            required
            maxLength={128}
            value={again}
            onChange={(event) => setAgain(event.target.value)}
            className="h-10"
          />
        )}
      </Field>
      <Problem>{problem}</Problem>
      <div className="flex justify-end">
        <Button type="submit" className="h-10 px-4" disabled={isBusy || !current || !next || !again}>
          {isBusy ? "Changing…" : "Change password"}
        </Button>
      </div>
    </form>
  );
}

function Export() {
  const { isBusy, problem, run } = useChange();
  return (
    <section>
      <SectionTitle>Your data</SectionTitle>
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-md text-sm text-muted-foreground">
            Download every project, note and question as one JSON file, including private and out-of-date notes.
          </p>
          <Button
            variant="outline"
            className="h-10 px-4"
            disabled={isBusy}
            onClick={() => void run(async () => download(await exportEverything()))}
          >
            <Download aria-hidden="true" /> {isBusy ? "Preparing…" : "Download"}
          </Button>
        </div>
        <Problem>{problem}</Problem>
      </Panel>
    </section>
  );
}

function download(data: object) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `atom-memory-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  // The browser needs the address until the download has started.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function DeleteAccount() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <section>
      <SectionTitle>Delete account</SectionTitle>
      <Panel className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-md text-sm text-muted-foreground">
          Removes your account and every project, note, share and question in it. Download your data first if you want
          to keep it.
        </p>
        <Button variant="destructive" className="h-10 px-4" onClick={() => setIsOpen(true)}>
          Delete account
        </Button>
      </Panel>
      <Sheet
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Delete your account?"
        text="Everything goes for good, and people you share with lose access. This can't be undone."
      >
        <PasswordToConfirm
          action="Delete everything"
          busy="Deleting…"
          onConfirm={async (password) => {
            await calls.remove(password);
            // A fresh page load, so nothing of this person stays in memory.
            window.location.replace("/");
          }}
        />
      </Sheet>
    </section>
  );
}

/** A change the service only makes for someone who knows the password. */
function PasswordToConfirm({ action, busy, onConfirm }: {
  action: string;
  busy: string;
  onConfirm: (password: string) => Promise<unknown>;
}) {
  const { account } = useMemory();
  const [password, setPassword] = useState("");
  const { isBusy, problem, run } = useChange();
  return (
    <form
      data-unsaved={password ? true : undefined}
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        void run(() => onConfirm(password));
      }}
    >
      <input type="email" autoComplete="username" value={account?.email ?? ""} readOnly hidden />
      <Field label="Your password">
        {(id) => (
          <Input
            id={id}
            type="password"
            autoComplete="current-password"
            required
            maxLength={128}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="h-10"
          />
        )}
      </Field>
      <Problem>{problem}</Problem>
      <div className="flex justify-end">
        <Button type="submit" variant="destructive" className="h-10 px-4" disabled={isBusy || !password}>
          {isBusy ? busy : action}
        </Button>
      </div>
    </form>
  );
}
