import type { Finding, Plan, Task, TaskStatus, Understanding } from "@atom/contracts";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

type BadgeVariant = React.ComponentProps<typeof Badge>["variant"];

const taskStatus: Record<TaskStatus, { label: string; variant: BadgeVariant }> = {
  queued: { label: "Waiting", variant: "outline" },
  running: { label: "Working", variant: "default" },
  done: { label: "Done", variant: "secondary" },
  failed: { label: "Failed", variant: "destructive" },
  cancelled: { label: "Stopped", variant: "outline" },
  needs_input: { label: "Needs your answer", variant: "destructive" },
};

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

export function DetailsPanel({
  plans,
  tasks,
  findings,
  understanding,
}: {
  plans: Plan[];
  tasks: Task[];
  findings: Finding[];
  understanding: Understanding | null;
}) {
  return (
    <aside
      id="details"
      aria-label="ATOM's work"
      className="min-w-0 border-t p-4 lg:min-h-0 lg:overflow-y-auto lg:border-t-0 lg:border-l"
    >
      <Tabs defaultValue="work" className="gap-4">
        <TabsList className="w-full group-data-horizontal/tabs:h-11 lg:group-data-horizontal/tabs:h-9">
          <TabsTrigger value="work">Work</TabsTrigger>
          <TabsTrigger value="findings">Findings</TabsTrigger>
          <TabsTrigger value="understood">Understood</TabsTrigger>
        </TabsList>
        <TabsContent value="work">
          <WorkTab plans={plans} tasks={tasks} />
        </TabsContent>
        <TabsContent value="findings">
          <FindingsTab findings={findings} />
        </TabsContent>
        <TabsContent value="understood">
          <UnderstoodTab understanding={understanding} />
        </TabsContent>
      </Tabs>
    </aside>
  );
}

function WorkTab({ plans, tasks }: { plans: Plan[]; tasks: Task[] }) {
  if (tasks.length === 0) return <Empty>Tasks will show up here once ATOM starts working.</Empty>;

  const oldPlanIds = new Set(
    plans.filter((plan) => plan.status === "superseded").map((plan) => plan.id),
  );
  const currentTasks = tasks.filter((task) => !oldPlanIds.has(task.plan_id));
  const oldTasks = tasks.filter((task) => oldPlanIds.has(task.plan_id));

  return (
    <div className="space-y-6">
      <TaskGroup title="Current plan" tasks={currentTasks} allTasks={tasks} />
      {oldTasks.length > 0 && (
        <TaskGroup title="From the old plan" tasks={oldTasks} allTasks={tasks} muted />
      )}
    </div>
  );
}

function TaskGroup({
  title,
  tasks,
  allTasks,
  muted = false,
}: {
  title: string;
  tasks: Task[];
  allTasks: Task[];
  muted?: boolean;
}) {
  return (
    <section>
      <SectionTitle>{title}</SectionTitle>
      <ul className="divide-y">
        {tasks.map((task) => {
          const waitingFor = allTasks.filter(
            (other) => task.depends_on.includes(other.id) && other.status !== "done",
          );
          return (
            <li key={task.id} className="py-3">
              <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                <h3 className={cn("font-medium", muted && "text-muted-foreground")}>{task.title}</h3>
                <Badge variant={taskStatus[task.status].variant}>
                  {taskStatus[task.status].label}
                </Badge>
              </div>
              <p className="mt-1 text-muted-foreground">{task.instructions}</p>
              {waitingFor.length > 0 && (
                <p className="mt-1 text-muted-foreground">
                  Starts after: {waitingFor.map((other) => other.title).join(", ")}
                </p>
              )}
            </li>
          );
        })}
      </ul>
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
          <li key={finding.id} className="space-y-2 py-4 first:pt-0">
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
