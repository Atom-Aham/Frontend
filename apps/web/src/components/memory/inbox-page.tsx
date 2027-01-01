"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { formatDate } from "@/lib/format";
import { memory } from "@/lib/memory/client";
import type { Inbox, Question } from "@/lib/memory/types";
import { projectPath } from "@/lib/paths";
import { useMemory } from "./memory-context";
import { Confirm, Empty, PageHeader, Panel, Problem, SectionTitle, useChange } from "./parts";

/** Invitations, questions both ways, and who read what you share. */
export function InboxPage({ inbox }: { inbox: Inbox }) {
  const { invites, questions_for_me: forMe, my_questions: asked, recent_reads: reads, totals } = inbox;
  const { showOlder } = useMemory();
  const { isBusy, run } = useChange();
  const isEmpty = invites.length + forMe.length + asked.length + reads.length === 0;

  return (
    <div className="space-y-10">
      <PageHeader label="Inbox" title="Between you and others" text="Invitations, questions and answers about shared projects." />
      {isEmpty && (
        <Empty title="Nothing waiting" text="Share a project, or accept an invitation, and it shows up here." />
      )}
      {invites.length > 0 && (
        <section>
          <SectionTitle count={totals?.invites ?? invites.length}>Invitations</SectionTitle>
          <ul className="space-y-3">
            {invites.map((invite) => (
              <InviteCard key={invite.project.id} invite={invite} />
            ))}
          </ul>
        </section>
      )}
      {forMe.length > 0 && (
        <section>
          <SectionTitle count={totals?.questions_for_me ?? forMe.length}>Questions for you</SectionTitle>
          <ul className="space-y-3">
            {forMe.map((question) => (
              <QuestionCard key={question.id} question={question} isForMe />
            ))}
          </ul>
        </section>
      )}
      {asked.length > 0 && (
        <section>
          <SectionTitle count={totals?.my_questions ?? asked.length}>Questions you asked</SectionTitle>
          <ul className="space-y-3">
            {asked.map((question) => (
              <QuestionCard key={question.id} question={question} />
            ))}
          </ul>
        </section>
      )}
      {inbox.next_offset !== undefined && (
        <Button variant="outline" className="h-10 px-4" disabled={isBusy} onClick={() => void run(showOlder)}>
          {isBusy ? "Loading…" : "Show older"}
        </Button>
      )}
      {reads.length > 0 && (
        <section>
          <SectionTitle>Who read your shared projects lately</SectionTitle>
          <Panel className="py-2">
            <ul className="divide-y">
              {reads.map((read, i) => (
                <li key={i} className="flex flex-wrap justify-between gap-x-4 py-2.5 text-sm">
                  <span className="wrap-anywhere">
                    {read.reader.name} <span className="text-muted-foreground">read</span>{" "}
                    <Link href={projectPath(read.project.id)} className="underline-offset-4 hover:underline">
                      {read.project.name}
                    </Link>
                  </span>
                  <time dateTime={read.read_at} className="text-muted-foreground">
                    {formatDate(read.read_at)}
                  </time>
                </li>
              ))}
            </ul>
          </Panel>
        </section>
      )}
    </div>
  );
}

function InviteCard({ invite }: { invite: Inbox["invites"][number] }) {
  const { reload } = useMemory();
  const { isBusy, problem, run } = useChange();
  const respond = (tool: "accept_project" | "leave_project") =>
    void run(async () => {
      await memory(tool, { project_id: invite.project.id });
      await reload();
    });

  return (
    <li>
      <Panel className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="font-medium wrap-anywhere">{invite.project.name}</p>
          <p className="text-sm text-muted-foreground wrap-anywhere">
            {invite.from.name} ({invite.from.email}) wants to share this with you · {formatDate(invite.invited_at)}
          </p>
          <Problem>{problem}</Problem>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="h-10 px-4" disabled={isBusy} onClick={() => respond("leave_project")}>
            Decline
          </Button>
          <Button className="h-10 px-4" disabled={isBusy} onClick={() => respond("accept_project")}>
            Accept
          </Button>
        </div>
      </Panel>
    </li>
  );
}

function QuestionCard({ question, isForMe = false }: { question: Question; isForMe?: boolean }) {
  const { reload } = useMemory();
  const [answer, setAnswer] = useState("");
  const [isKept, setIsKept] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const { isBusy, problem, run } = useChange();
  const other = isForMe ? question.from : question.to;

  return (
    <li>
      <Panel>
        <p className="text-xs text-muted-foreground wrap-anywhere">
          {isForMe ? `${other.name} asked` : `You asked ${other.name}`} about {question.project.name} ·{" "}
          {formatDate(question.created_at)}
        </p>
        <p className="mt-1.5 whitespace-pre-line wrap-anywhere">{question.question}</p>
        {question.answer !== null && (
          <p className="mt-3 border-l-2 border-foreground/25 pl-3 whitespace-pre-line text-muted-foreground wrap-anywhere">
            {question.answer}
          </p>
        )}
        {question.answer === null && !isForMe && (
          <p className="mt-3 text-sm text-muted-foreground">
            {question.has_access
              ? "No answer yet."
              : question.answered_at
                ? "Answered. You can't read this project any more, so the answer is hidden."
                : "You can't read this project any more, so an answer won't show here."}
          </p>
        )}
        {question.answer === null && isForMe && !question.has_access && (
          <p className="mt-3 text-sm text-muted-foreground">You stopped sharing this project with {other.name}.</p>
        )}
        {question.answer === null && isForMe && question.has_access && (
          <form
            data-unsaved={answer.trim() ? true : undefined}
            className="mt-3 space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              void run(async () => {
                await memory("answer", { question_id: question.id, answer: answer.trim(), save_as_note: isKept });
                await reload();
              });
            }}
          >
            <Textarea
              aria-label={`Your answer to ${other.name}`}
              placeholder={`Your answer to ${other.name}`}
              maxLength={2000}
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                <input
                  type="checkbox"
                  checked={isKept}
                  onChange={(event) => setIsKept(event.target.checked)}
                  className="size-4 accent-primary"
                />
                Also save it as a note in {question.project.name}
              </label>
              <Button type="submit" className="ml-auto h-10 px-4" disabled={isBusy || !answer.trim()}>
                {isBusy ? "Sending…" : "Send answer"}
              </Button>
            </div>
            <Problem>{problem}</Problem>
          </form>
        )}
        <Button
          variant="ghost"
          className="mt-2 -ml-2.5 h-9 px-2.5 text-muted-foreground"
          onClick={() => setIsDeleting(true)}
        >
          Delete
        </Button>
      </Panel>
      <Confirm
        isOpen={isDeleting}
        onClose={() => setIsDeleting(false)}
        title="Delete this question?"
        text={`The question and its answer disappear for you and ${other.name}.`}
        action="Delete"
        onConfirm={async () => {
          await memory("delete_question", { question_id: question.id });
          await reload();
        }}
      />
    </li>
  );
}
