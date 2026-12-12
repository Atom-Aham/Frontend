"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { ChatPanel } from "@/components/atom/chat-panel";
import { DemoControls } from "@/components/atom/demo-controls";
import { DetailsPanel } from "@/components/atom/details-panel";
import { mockEventSource } from "@/lib/events/mock-event-source";
import { useConversationEvents } from "@/lib/events/use-conversation-events";
import { land } from "@/lib/fly-through";
import { flare, prefersLessMotion, setWorking } from "@/lib/space";
import { NEW_CONVERSATION_ID, type ConversationDetail } from "@/mocks";
import { storyScripts } from "@/mocks/stories";

const isDevelopment = process.env.NODE_ENV === "development";

/** The chat and ATOM's work, side by side, fed by the same live updates. */
export function ConversationView({ detail }: { detail: ConversationDetail }) {
  // A new key makes React start over: chat, tasks and the demo story.
  const [run, setRun] = useState(0);
  const { id } = detail.conversation;

  // Next.js keeps recent pages alive in the background, with their messages.
  // That suits a saved conversation, but a new one should always open empty.
  useLayoutEffect(() => {
    if (id !== NEW_CONVERSATION_ID) return;
    return () => setRun((current) => current + 1);
  }, [id]);

  function restart() {
    mockEventSource.restart(id);
    setRun(run + 1);
  }

  return <LiveConversation key={run} detail={detail} onRestart={restart} />;
}

function LiveConversation({
  detail,
  onRestart,
}: {
  detail: ConversationDetail;
  onRestart: () => void;
}) {
  const { conversation } = detail;
  const script = storyScripts.get(conversation.id);
  const detailsId = useId();
  const state = useConversationEvents(detail);
  const questions = state.tasks
    .filter((task) => task.status === "needs_input")
    .map((task) => ({ id: task.id, title: task.title, text: state.notes[task.id] ?? "" }));

  // Coming from the sign-in page, the flight ends once this page is here.
  useEffect(land, []);

  // While tasks run, the black hole is busier.
  const isWorking = state.tasks.some((task) => task.status === "running");
  useEffect(() => {
    setWorking(isWorking);
    return () => setWorking(false);
  }, [isWorking]);

  return (
    <>
      <FindingStar count={state.findings.length} />
      <ChatPanel
        conversationId={conversation.id}
        title={conversation.title}
        messages={detail.messages}
        questions={questions}
        detailsId={detailsId}
        onUserMessage={(text) => mockEventSource.handleUserMessage(text)}
      />
      <DetailsPanel id={detailsId} state={state}>
        {isDevelopment && script && (
          <DemoControls onRestart={onRestart}>
            {script.planChange && <p>To change the plan, send: {script.planChange.example}</p>}
          </DemoControls>
        )}
      </DetailsPanel>
    </>
  );
}

/** A new finding arrives as a shooting star, and the black hole flares up. */
function FindingStar({ count }: { count: number }) {
  const star = useRef<HTMLDivElement>(null);
  const seen = useRef(count);

  useEffect(() => {
    const isNew = count > seen.current;
    seen.current = count;
    if (!isNew) return;
    flare();
    if (prefersLessMotion()) return;
    star.current?.animate(
      [
        { opacity: 0, transform: "translateX(-60vw)" },
        { opacity: 1, offset: 0.3 },
        { opacity: 0, transform: "translateX(0)" },
      ],
      { duration: 1300, easing: "ease-in" },
    );
  }, [count]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed top-1/3 right-[8vw] -z-10 rotate-14">
      <div
        ref={star}
        className="h-0.5 w-44 rounded-full bg-linear-to-l from-primary to-transparent opacity-0"
      />
    </div>
  );
}
