"use client";

import { useState } from "react";
import { ChatPanel } from "@/components/atom/chat-panel";
import { DemoControls } from "@/components/atom/demo-controls";
import { DetailsPanel } from "@/components/atom/details-panel";
import { mockEventSource } from "@/lib/events/mock-event-source";
import { useConversationEvents } from "@/lib/events/use-conversation-events";
import type { ConversationDetail } from "@/mocks";

const isDevelopment = process.env.NODE_ENV === "development";

/** The chat and ATOM's work, side by side, fed by the same live updates. */
export function ConversationView({ detail }: { detail: ConversationDetail }) {
  // A new key makes React start over: chat, tasks and the demo story.
  const [run, setRun] = useState(0);
  return <LiveConversation key={run} detail={detail} onRestart={() => setRun(run + 1)} />;
}

function LiveConversation({
  detail,
  onRestart,
}: {
  detail: ConversationDetail;
  onRestart: () => void;
}) {
  const { conversation } = detail;
  const state = useConversationEvents(conversation.id, detail.tasks, detail.findings);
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
        onUserMessage={(text) => mockEventSource.handleUserMessage(text)}
      />
      <DetailsPanel state={state} understanding={detail.understanding}>
        {isDevelopment && detail.tasks.length > 0 && <DemoControls onRestart={onRestart} />}
      </DetailsPanel>
    </>
  );
}
