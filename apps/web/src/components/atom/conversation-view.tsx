"use client";

import { useId, useLayoutEffect, useState } from "react";
import { ChatPanel } from "@/components/atom/chat-panel";
import { DemoControls } from "@/components/atom/demo-controls";
import { DetailsPanel } from "@/components/atom/details-panel";
import { mockEventSource } from "@/lib/events/mock-event-source";
import { useConversationEvents } from "@/lib/events/use-conversation-events";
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

  return (
    <>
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
