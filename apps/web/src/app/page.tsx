import Link from "next/link";
import { Plus } from "lucide-react";
import { Logo } from "@/components/atom/logo";
import { buttonVariants } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { listConversations, NEW_CONVERSATION_ID } from "@/mocks";

export default function HomePage() {
  const conversations = listConversations();

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-16">
      <header className="flex items-center justify-between py-4">
        <Logo />
        <Link
          href="/sign-in"
          className="py-2 text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          Sign out
        </Link>
      </header>

      <main className="pt-8 sm:pt-16">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold tracking-tight">Your conversations</h1>
          <Link
            href={`/c/${NEW_CONVERSATION_ID}`}
            className={cn(buttonVariants(), "h-11 px-4")}
          >
            <Plus aria-hidden="true" />
            New conversation
          </Link>
        </div>

        <ul className="mt-6 divide-y border-y">
          {conversations.map((conversation) => (
            <li key={conversation.id}>
              <Link
                href={`/c/${conversation.id}`}
                className="flex items-baseline justify-between gap-4 px-2 py-4 hover:bg-muted/60"
              >
                <span className="min-w-0 truncate font-medium">{conversation.title}</span>
                <span className="shrink-0 text-sm text-muted-foreground">
                  {formatDate(conversation.created_at)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
