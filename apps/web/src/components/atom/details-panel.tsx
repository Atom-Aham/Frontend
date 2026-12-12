"use client";

import { useState } from "react";
import type { Finding, Task, TaskStatus, Understanding } from "@atom/contracts";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Activity, ConversationState } from "@/lib/events/reducer";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

/** The order the groups appear in: what needs the user comes first. */
const taskGroups: { status: TaskStatus; title: string; dot: string }[] = [
  { status: "needs_input", title: "Needs your input", dot: "bg-primary" },
  { status: "running", title: "Running", dot: "bg-chart-2 motion-safe:animate-pulse" },
  { status: "queued", title: "Waiting", dot: "border border-muted-foreground" },
  { status: "done", title: "Done", dot: "bg-chart-3" },
  { status: "failed", title: "Failed", dot: "bg-destructive" },
  { status: "cancelled", title: "Cancelled", dot: "bg-muted-foreground" },
];

const validityLabel: Record<Finding["validity"], string> = {
  current: "Up to date",
  stale: "Out of date",
  superseded: "Replaced",
};

const assumptionLabel: Record<Understanding["assumptions"][number]["status"], string> = {
  assumed: "Not confirmed",
  confirmed: "Confirmed",
  rejected: "No longer true",
};

type Tab = keyof ConversationState["updates"];

/** On large screens only this part scrolls, so the tabs stay in reach. */
const tabContentStyle =
  "animate-in fade-in duration-300 motion-reduce:animate-none lg:-mr-4 lg:min-h-0 lg:overflow-y-auto lg:pr-4";

export function DetailsPanel({
  id,
  state,
  children,
}: {
  id: string;
  state: ConversationState;
  /** Shown below the tabs. */
  children?: React.ReactNode;
}) {
  const [tab, setTab] = useState<Tab>("work");
  // How many updates each tab had when the user last looked at it.
  const [viewed, setViewed] = useState({ work: 0, findings: 0, understood: 0 });

  function changeTab(next: Tab) {
    setViewed({ ...viewed, [tab]: state.updates[tab] });
    setTab(next);
  }

  const newCount = (name: Tab) =>
    tab === name ? 0 : state.updates[name] - viewed[name];

  return (
    <aside
      id={id}
      aria-label="ATOM's work"
      className="min-w-0 border-t bg-sidebar p-4 max-lg:edge-fade-x lg:flex lg:min-h-0 lg:flex-col lg:border-t-0 lg:border-l lg:edge-fade-y"
    >
      <p role="status" className="sr-only">
        {state.activity[0]?.text}
      </p>
      <Tabs value={tab} onValueChange={(value) => changeTab(value as Tab)} className="gap-4 lg:min-h-0 lg:flex-1">
        <TabsList className="w-full shrink-0 bg-foreground/6 group-data-horizontal/tabs:h-13 lg:group-data-horizontal/tabs:h-9">
          <TabsTrigger value="work">
            Work
            <NewCount count={newCount("work")} />
          </TabsTrigger>
          <TabsTrigger value="findings">
            Findings
            <NewCount count={newCount("findings")} />
          </TabsTrigger>
          <TabsTrigger value="understood">
            Understood
            <NewCount count={newCount("understood")} />
          </TabsTrigger>
        </TabsList>
        <TabsContent value="work" className={tabContentStyle}>
          <WorkTab state={state} />
        </TabsContent>
        <TabsContent value="findings" className={tabContentStyle}>
          <FindingsTab findings={state.findings} />
        </TabsContent>
        <TabsContent value="understood" className={tabContentStyle}>
          <UnderstoodTab understanding={state.understanding} />
        </TabsContent>
      </Tabs>
      {children}
    </aside>
  );
}

function NewCount({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="min-w-5 rounded-full bg-primary px-1.5 text-xs leading-5 text-primary-foreground tabular-nums">
      {count}
      <span className="sr-only"> new</span>
    </span>
  );
}

function WorkTab({ state }: { state: ConversationState }) {
  if (state.tasks.length === 0) {
    return <Empty>Tasks will show up here once ATOM starts working.</Empty>;
  }

  return (
    <div className="space-y-6">
      {taskGroups.map(({ status, title, dot }) => {
        const tasks = state.tasks.filter((task) => task.status === status);
        if (tasks.length === 0) return null;
        return (
          <section key={status}>
            <SectionTitle>
              <span aria-hidden="true" className={cn("mr-2 inline-block size-2 rounded-full", dot)} />
              {title}{" "}
              <span className="font-normal text-muted-foreground tabular-nums">{tasks.length}</span>
            </SectionTitle>
            <ul className="divide-y border-y">
              {tasks.map((task) => (
                <TaskRow key={task.id} task={task} note={state.notes[task.id]} />
              ))}
            </ul>
          </section>
        );
      })}
      <ActivityFeed activity={state.activity} />
    </div>
  );
}

function TaskRow({ task, note }: { task: Task; note: string | undefined }) {
  return (
    <li className="animate-in py-3 duration-500 fade-in slide-in-from-top-1 motion-reduce:animate-none">
      <h3 className={cn("font-medium", task.status === "cancelled" && "text-muted-foreground")}>
        {task.title}
      </h3>
      <p className="mt-0.5 text-muted-foreground">{task.instructions}</p>
      {note && (
        <p className={cn("mt-1", task.status === "failed" && "text-destructive")}>{note}</p>
      )}
    </li>
  );
}

function ActivityFeed({ activity }: { activity: Activity[] }) {
  if (activity.length === 0) return null;
  return (
    <section>
      <SectionTitle>Activity</SectionTitle>
      <ol className="space-y-2 text-xs text-muted-foreground">
        {activity.map((item) => (
          <li
            key={item.id}
            className="flex animate-in gap-3 duration-500 fade-in motion-reduce:animate-none"
          >
            <time dateTime={item.created_at} className="shrink-0 tabular-nums">
              {item.isLive
                ? new Date(item.created_at).toLocaleTimeString("en-GB")
                : formatDate(item.created_at)}
            </time>
            <span>{item.text}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function FindingsTab({ findings }: { findings: Finding[] }) {
  if (findings.length === 0) return <Empty>What ATOM finds will be saved here, with sources.</Empty>;

  return (
    <ul className="divide-y">
      {findings.map((finding) => {
        const current = finding.validity === "current";
        return (
          <li key={finding.id} className="animate-in space-y-2 py-4 duration-500 fade-in first:pt-0 motion-reduce:animate-none">
            <Badge variant={current ? "secondary" : "outline"}>
              {validityLabel[finding.validity]}
            </Badge>
            <h3 className={cn("font-medium", !current && "text-muted-foreground")}>
              {finding.summary}
            </h3>
            {finding.evidence.map((evidence) => (
              <figure key={evidence.source_url} className="text-muted-foreground">
                <blockquote>&ldquo;{evidence.quote}&rdquo;</blockquote>
                <figcaption className="mt-1 text-xs">
                  <a
                    href={evidence.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary underline underline-offset-4"
                  >
                    {new URL(evidence.source_url).hostname}
                  </a>
                  , checked {formatDate(evidence.retrieved_at)}
                </figcaption>
              </figure>
            ))}
          </li>
        );
      })}
    </ul>
  );
}

function UnderstoodTab({ understanding }: { understanding: Understanding | null }) {
  if (!understanding) return <Empty>ATOM will write down your goal and decisions here.</Empty>;

  return (
    <div className="space-y-6">
      <section>
        <SectionTitle>Goal</SectionTitle>
        <p>{understanding.goal}</p>
      </section>
      <TextList title="Decided" items={understanding.decisions} />
      <TextList title="Still to decide" items={understanding.open_questions} />
      <section>
        <SectionTitle>Assumptions</SectionTitle>
        <ul className="space-y-2">
          {understanding.assumptions.map((assumption) => (
            <li
              key={assumption.id}
              className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1"
            >
              <span className={cn(assumption.status === "rejected" && "text-muted-foreground line-through")}>
                {assumption.text}
              </span>
              <Badge variant={assumption.status === "confirmed" ? "secondary" : "outline"}>
                {assumptionLabel[assumption.status]}
              </Badge>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function TextList({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <section>
      <SectionTitle>{title}</SectionTitle>
      <ul className="list-disc space-y-1 pl-5">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-1 font-semibold">{children}</h2>;
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-8 text-center text-muted-foreground">{children}</p>;
}
