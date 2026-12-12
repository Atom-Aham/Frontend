"use client";

import { useEffect, useRef, useState } from "react";
import type { Message } from "@atom/contracts";
import { BlackHole } from "@/components/atom/black-hole";
import { Composer } from "@/components/atom/composer";
import { Button } from "@/components/ui/button";
import { sendMessage } from "@/lib/api/messages";
import { cn } from "@/lib/utils";

/** Something a task needs to know before it can go on. */
export type Question = { id: string; title: string; text: string };

/** New messages live in memory only, so refreshing the page clears them. */
export function ChatPanel({
  conversationId,
  title,
  messages: savedMessages,
  questions,
  detailsId,
  onUserMessage,
}: {
  conversationId: string;
  title: string;
  messages: Message[];
  questions: Question[];
  /** Where "See ATOM's work" jumps to on small screens. */
  detailsId: string;
  onUserMessage: (text: string) => void;
}) {
  const [messages, setMessages] = useState(savedMessages);
  const [replying, setReplying] = useState(false);
  /** Text of the message that got no reply, so "Try again" can resend it. */
  const [failedText, setFailedText] = useState<string | null>(null);
  const controller = useRef<AbortController | null>(null);
  const nextId = useRef(1);
  const end = useRef<HTMLDivElement>(null);
  const messageBox = useRef<HTMLTextAreaElement>(null);

  // Stop the reply when the user leaves the page.
  useEffect(() => () => controller.current?.abort(), []);

  // Keep new messages in view, but leave the page alone when it first opens.
  const lastMessage = messages.at(-1);
  const hasNewMessages = messages.length > savedMessages.length;
  useEffect(() => {
    if (hasNewMessages) end.current?.scrollIntoView({ block: "nearest" });
  }, [hasNewMessages, messages, failedText]);

  // Show a new question, but only scroll the chat itself. On a phone the whole
  // page scrolls, and it shouldn't jump while the user is reading the tasks.
  const questionCount = questions.length;
  useEffect(() => {
    const chat = end.current?.parentElement;
    if (questionCount > 0 && chat) chat.scrollTop = chat.scrollHeight;
  }, [questionCount]);

  function createMessage(role: Message["role"], text: string): Message {
    return {
      id: `local-${nextId.current++}`,
      conversation_id: conversationId,
      role,
      text,
      created_at: new Date().toISOString(),
    };
  }

  function send(text: string) {
    const question = createMessage("user", text);
    setMessages((current) => [...current, question]);
    onUserMessage(text);
    void getReply(text);
  }

  async function getReply(text: string) {
    const reply = createMessage("atom", "");
    const abort = new AbortController();
    controller.current = abort;
    setFailedText(null);
    setReplying(true);
    setMessages((current) => [...current, reply]);

    try {
      await sendMessage(
        conversationId,
        text,
        (chunk) =>
          setMessages((current) =>
            current.map((message) =>
              message.id === reply.id ? { ...message, text: message.text + chunk } : message,
            ),
          ),
        abort.signal,
      );
    } catch {
      if (!abort.signal.aborted) {
        // Drop the half-finished reply. "Try again" asks for a whole new one.
        setMessages((current) => current.filter((message) => message.id !== reply.id));
        setFailedText(text);
      }
    }

    // Stopped before the first word: leave no empty bubble behind.
    setMessages((current) =>
      current.filter((message) => message.id !== reply.id || message.text !== ""),
    );
    setReplying(false);
  }

  return (
    <section aria-label="Chat" className="relative isolate flex min-w-0 flex-col overflow-hidden lg:min-h-0">
      {messages.length > 0 && (
        <BlackHole
          sizes="900px"
          className="absolute top-1/2 left-1/2 -z-10 hidden w-225 -translate-1/2 opacity-15 lg:block"
        />
      )}
      <header className="flex items-center justify-between gap-4 border-b px-4 py-1 lg:px-6 lg:py-3">
        <h1 className="min-w-0 truncate text-base font-semibold">{title}</h1>
        <a
          href={`#${detailsId}`}
          className="shrink-0 py-3 text-sm text-primary underline-offset-4 hover:underline lg:hidden"
        >
          See ATOM&apos;s work
        </a>
      </header>

      <div className="flex-1 px-4 py-6 lg:min-h-0 lg:overflow-y-auto lg:px-6">
        {messages.length === 0 ? (
          <div className="flex min-h-full animate-in flex-col items-center justify-center text-center duration-700 fade-in motion-reduce:animate-none">
            <BlackHole sizes="(min-width: 640px) 576px, 110vw" className="-my-4 w-[110vw] sm:w-144" />
            <h2 className="text-2xl font-semibold tracking-tight">What are you working on?</h2>
            <p className="mt-2 max-w-md text-balance text-muted-foreground">
              Tell ATOM your goal. It will split up the work and show you what it finds.
            </p>
          </div>
        ) : (
          <ol className="mx-auto max-w-2xl space-y-6">
            {/* A reply starts empty. "ATOM is typing" stands in until the first word. */}
            {messages
              .filter((message) => message.text !== "")
              .map((message) => (
                <ChatMessage key={message.id} message={message} />
              ))}
          </ol>
        )}
        {replying && (
          <p className="mx-auto mt-3 max-w-2xl text-xs text-primary motion-safe:animate-pulse">ATOM is typing…</p>
        )}
        {questions.map((question) => (
          <section
            key={question.id}
            aria-label="ATOM needs your answer"
            className="mx-auto mt-6 max-w-2xl animate-in rounded-lg border border-primary/50 bg-card px-4 py-3 text-sm duration-300 fade-in slide-in-from-bottom-2 motion-reduce:animate-none"
          >
            <p className="text-xs text-muted-foreground">Needs your answer for: {question.title}</p>
            <p className="mt-1 font-medium">{question.text}</p>
            <Button
              variant="outline"
              className="mt-3 h-11 lg:h-9"
              onClick={() => messageBox.current?.focus()}
            >
              Answer
            </Button>
          </section>
        ))}
        {failedText !== null && (
          <div
            role="alert"
            className="mx-auto mt-6 flex max-w-2xl flex-wrap items-center justify-between gap-3 rounded-lg bg-destructive/10 px-4 py-3 text-sm"
          >
            <p>ATOM couldn&apos;t reply. Check your connection and try again.</p>
            <Button variant="outline" className="h-11 lg:h-9" onClick={() => getReply(failedText)}>
              Try again
            </Button>
          </div>
        )}
        <div ref={end} className="-mt-px h-px" />
      </div>

      {/* Read out once, when the reply is complete, instead of word by word. */}
      <p role="status" className="sr-only">
        {replying ? "ATOM is typing" : lastMessage?.role === "atom" && hasNewMessages ? lastMessage.text : ""}
      </p>

      <Composer
        textareaRef={messageBox}
        replying={replying}
        onSend={send}
        onStop={() => controller.current?.abort()}
      />
    </section>
  );
}

function ChatMessage({ message }: { message: Message }) {
  const fromUser = message.role === "user";
  return (
    <li
      className={cn(
        "flex animate-in flex-col duration-300 fade-in slide-in-from-bottom-2 motion-reduce:animate-none",
        fromUser && "items-end",
      )}
    >
      <span className="mb-1 text-xs text-muted-foreground">{fromUser ? "You" : "ATOM"}</span>
      <p
        className={cn(
          "text-[0.9375rem] leading-relaxed wrap-anywhere whitespace-pre-line",
          fromUser && "max-w-[85%] rounded-2xl bg-muted px-4 py-2.5",
        )}
      >
        {message.text}
      </p>
    </li>
  );
}
