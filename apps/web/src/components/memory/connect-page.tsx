"use client";

import { useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MCP_URL } from "@/lib/memory/settings";
import { PageHeader, Panel, SectionTitle } from "./parts";

const json = (value: object) => JSON.stringify(value, null, 2);

const apps: { id: string; name: string; steps: ReactNode[]; code?: string }[] = [
  {
    id: "claude",
    name: "Claude",
    steps: [
      <>Open <b>Customize</b>, then <b>Connectors</b>.</>,
      <>Press <b>Add</b>, then <b>Add custom connector</b>.</>,
      <>Name it ATOM and paste the address above.</>,
      <>Finish the steps and sign in with your ATOM account.</>,
    ],
  },
  {
    id: "claude-code",
    name: "Claude Code",
    steps: [<>Run this in a terminal.</>, <>Start Claude Code, type <b>/mcp</b>, pick atom and sign in.</>],
    code: `claude mcp add --transport http atom ${MCP_URL}`,
  },
  {
    id: "codex",
    name: "Codex",
    steps: [<>Run these in a terminal.</>, <>Your browser opens. Sign in with your ATOM account.</>],
    code: `codex mcp add atom --url ${MCP_URL}\ncodex mcp login atom`,
  },
  {
    id: "cursor",
    name: "Cursor",
    steps: [<>Put this in <b>~/.cursor/mcp.json</b>.</>, <>Open the MCP settings in Cursor and sign in to atom.</>],
    code: json({ mcpServers: { atom: { url: MCP_URL } } }),
  },
  {
    id: "vs-code",
    name: "VS Code",
    steps: [<>Put this in <b>.vscode/mcp.json</b>, or run <b>MCP: Add Server</b>.</>, <>Start the server and sign in when VS Code asks.</>],
    code: json({ servers: { atom: { type: "http", url: MCP_URL } } }),
  },
];

/** How to give an AI app this memory. */
export function ConnectPage() {
  return (
    <div className="space-y-10">
      <PageHeader
        label="Connect an AI"
        title="One memory for every AI you use"
        text="Add ATOM once in each app. They all read and save the same notes."
      />
      <section>
        <SectionTitle>Your memory&apos;s address</SectionTitle>
        <Panel className="flex items-center justify-between gap-3 py-3 pr-3">
          <code className="min-w-0 font-mono text-sm wrap-anywhere">{MCP_URL}</code>
          <CopyButton text={MCP_URL} />
        </Panel>
      </section>
      <Tabs defaultValue="claude" className="gap-4">
        <TabsList variant="line" aria-label="AI apps" className="max-w-full justify-start overflow-x-auto overflow-y-hidden group-data-horizontal/tabs:h-11">
          {apps.map(({ id, name }) => (
            <TabsTrigger key={id} value={id} className="flex-none px-3">
              {name}
            </TabsTrigger>
          ))}
        </TabsList>
        {apps.map(({ id, steps, code }) => (
          <TabsContent key={id} value={id}>
            <Panel>
              <ol className="space-y-3">
                {steps.map((step, i) => (
                  <li key={i} className="flex gap-3 text-sm leading-6">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full border text-xs text-muted-foreground">
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
              {code && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border bg-black/40 p-3">
                  <pre className="min-w-0 flex-1 overflow-x-auto py-1 font-mono text-xs leading-5">{code}</pre>
                  <CopyButton text={code} />
                </div>
              )}
            </Panel>
          </TabsContent>
        ))}
      </Tabs>
      <section>
        <SectionTitle>Then try it</SectionTitle>
        <p className="max-w-xl text-muted-foreground">
          Tell your AI something worth keeping, like &ldquo;I prefer short answers&rdquo;. It saves a note, and you can
          see it here. Another app you connect knows it too.
        </p>
      </section>
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  return (
    <Button
      variant="outline"
      className="h-9 shrink-0 px-3"
      onClick={async () => {
        const next = await navigator.clipboard.writeText(text).then(() => "copied" as const, () => "failed" as const);
        setState(next);
        setTimeout(() => setState("idle"), 2000);
      }}
    >
      {state === "copied" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      <span aria-live="polite">{{ idle: "Copy", copied: "Copied", failed: "Select it and copy" }[state]}</span>
    </Button>
  );
}
