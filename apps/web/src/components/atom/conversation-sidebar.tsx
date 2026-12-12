import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";
import type { Conversation } from "@atom/contracts";
import { Logo } from "@/components/atom/logo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { NEW_CONVERSATION_ID } from "@/mocks";

/** On small screens this shrinks to a top bar with a back link. */
export function ConversationSidebar({
  conversations,
  activeId,
}: {
  conversations: Conversation[];
  activeId: string;
}) {
  return (
    <aside className="flex items-center justify-between gap-3 border-b bg-sidebar px-4 py-2 lg:min-h-0 lg:flex-col lg:items-stretch lg:justify-start lg:gap-4 lg:border-r lg:border-b-0 lg:p-4">
      <Link
        href="/"
        className="inline-flex min-h-11 items-center gap-2 rounded-md"
        aria-label="ATOM, all conversations"
      >
        <ArrowLeft className="size-4 text-muted-foreground lg:hidden" aria-hidden="true" />
        <Logo />
      </Link>
      <Link
        href={`/c/${NEW_CONVERSATION_ID}`}
        className={cn(buttonVariants({ variant: "outline" }), "h-11 px-3 lg:h-9")}
      >
        <Plus aria-hidden="true" />
        New conversation
      </Link>
      <nav aria-label="Conversations" className="hidden min-h-0 overflow-y-auto lg:block">
        <ul className="space-y-1">
          {conversations.map((conversation) => {
            const active = conversation.id === activeId;
            return (
              <li key={conversation.id}>
                <Link
                  href={`/c/${conversation.id}`}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "block truncate rounded-md px-3 py-2 text-sm hover:bg-foreground/5",
                    active && "bg-foreground/5 font-medium",
                  )}
                >
                  {conversation.title}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
