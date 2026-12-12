import { ArrowUp } from "lucide-react";
import type { Message } from "@atom/contracts";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export function ChatPanel({ title, messages }: { title: string; messages: Message[] }) {
  return (
    <section aria-label="Chat" className="flex min-w-0 flex-col lg:min-h-0">
      <header className="flex items-center justify-between gap-4 border-b px-4 py-3 lg:px-6">
        <h1 className="min-w-0 truncate text-base font-semibold">{title}</h1>
        <a
          href="#details"
          className="shrink-0 py-2 text-sm text-primary underline-offset-4 hover:underline lg:hidden"
        >
          See ATOM&apos;s work
        </a>
      </header>

      <div className="flex-1 px-4 py-6 lg:min-h-0 lg:overflow-y-auto lg:px-6">
        {messages.length === 0 ? (
          <div className="mx-auto max-w-md py-16 text-center">
            <h2 className="text-lg font-semibold">What are you working on?</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Tell ATOM your goal. It will split up the work and show you what it finds.
            </p>
          </div>
        ) : (
          <ol className="mx-auto max-w-2xl space-y-6">
            {messages.map((message) => (
              <ChatMessage key={message.id} message={message} />
            ))}
          </ol>
        )}
      </div>

      <Composer />
    </section>
  );
}

function ChatMessage({ message }: { message: Message }) {
  const fromUser = message.role === "user";
  return (
    <li className={cn("flex flex-col", fromUser && "items-end")}>
      <span className="mb-1 text-xs text-muted-foreground">{fromUser ? "You" : "ATOM"}</span>
      <p
        className={cn(
          "text-[0.9375rem] leading-relaxed whitespace-pre-line",
          fromUser && "max-w-[85%] rounded-2xl bg-muted px-4 py-2.5",
        )}
      >
        {message.text}
      </p>
    </li>
  );
}

/** Looks only for now: sending is switched off until the backend is connected. */
function Composer() {
  return (
    <div className="border-t px-4 py-3 lg:px-6">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-end gap-2">
          <Textarea
            aria-label="Message ATOM"
            aria-describedby="composer-note"
            placeholder="Message ATOM"
            rows={1}
            className="max-h-40 min-h-11 resize-none py-2.5"
          />
          <Button disabled aria-label="Send message" className="size-11">
            <ArrowUp aria-hidden="true" />
          </Button>
        </div>
        <p id="composer-note" className="mt-2 text-xs text-muted-foreground">
          This is a preview. Sending messages isn&apos;t connected yet.
        </p>
      </div>
    </div>
  );
}
