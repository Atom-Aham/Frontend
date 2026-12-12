import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChatPanel } from "@/components/atom/chat-panel";
import { ConversationSidebar } from "@/components/atom/conversation-sidebar";
import { DetailsPanel } from "@/components/atom/details-panel";
import { getConversation, listConversations, NEW_CONVERSATION_ID } from "@/mocks";

export function generateStaticParams() {
  return [...listConversations().map(({ id }) => ({ id })), { id: NEW_CONVERSATION_ID }];
}

export async function generateMetadata({ params }: PageProps<"/c/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: getConversation(id)?.conversation.title ?? "Not found" };
}

export default async function ConversationPage({ params }: PageProps<"/c/[id]">) {
  const { id } = await params;
  const detail = getConversation(id);
  if (!detail) notFound();

  return (
    <main className="flex flex-1 flex-col lg:grid lg:h-dvh lg:flex-none lg:grid-cols-[15rem_minmax(0,1fr)_22rem] lg:grid-rows-[minmax(0,1fr)]">
      <ConversationSidebar conversations={listConversations()} activeId={id} />
      <ChatPanel
        key={id}
        conversationId={id}
        title={detail.conversation.title}
        messages={detail.messages}
      />
      <DetailsPanel
        plans={detail.plans}
        tasks={detail.tasks}
        findings={detail.findings}
        understanding={detail.understanding}
      />
    </main>
  );
}
