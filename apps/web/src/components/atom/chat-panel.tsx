"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, Copy, Paperclip, Square, Volume2 } from "lucide-react";
import type { Message } from "@atom/contracts";
import { BlackHole } from "@/components/atom/black-hole";
import { Composer } from "@/components/atom/composer";
import { Button } from "@/components/ui/button";
import { sendMessage } from "@/lib/api/messages";
import { prefersLessMotion, setThinking } from "@/lib/space";
import { cn } from "@/lib/utils";

/** Something a task needs to know before it can go on. */
export type Question = { id: string; title: string; text: string };

/** The files are only names for now. ATOM can't read files yet. */
type ChatMessage = Message & { fileNames?: string[] };

/** Ideas for an empty chat. Choosing one only fills in the message box. */
const examples = [
  "Plan a two-day team trip",
  "Compare laptops for college",
  "Make a study plan for my exams",
];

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
  const [messages, setMessages] = useState<ChatMessage[]>(savedMessages);
  const [draft, setDraft] = useState("");
  const [replying, setReplying] = useState(false);
  /** Text of the message that got no reply, so "Try again" can resend it. */
  const [failedText, setFailedText] = useState<string | null>(null);
  const controller = useRef<AbortController | null>(null);
  const nextId = useRef(1);
  const end = useRef<HTMLDivElement>(null);
  const messageBox = useRef<HTMLTextAreaElement>(null);
  const streak = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLFormElement>(null);
  /** Where the message box was before the first message moved it down. */
  const composerTop = useRef<number | null>(null);

  // Stop the reply when the user leaves the page.
  useEffect(() => () => controller.current?.abort(), []);

  // While ATOM replies, the black hole spins faster.
  useEffect(() => {
    setThinking(replying);
    return () => setThinking(false);
  }, [replying]);

  // The message box starts in the middle and glides down after the first message.
  const isEmpty = messages.length === 0;
  useLayoutEffect(() => {
    if (isEmpty || composerTop.current === null || !composer.current) return;
    const distance = composerTop.current - composer.current.getBoundingClientRect().top;
    composerTop.current = null;
    if (prefersLessMotion()) return;
    composer.current.animate(
      [{ transform: `translateY(${distance}px)` }, { transform: "translateY(0)" }],
      { duration: 700, easing: "cubic-bezier(0.3, 0.9, 0.3, 1)" },
    );
  }, [isEmpty]);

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
    if (questionCount > 0 && chat) chat.scrollTo(0, chat.scrollHeight);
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

  function send(text: string, fileNames: string[]) {
    const question = { ...createMessage("user", text), fileNames };
    if (isEmpty) composerTop.current = composer.current?.getBoundingClientRect().top ?? null;
    setMessages((current) => [...current, question]);
    onUserMessage(text);
    sendStreak();
    void getReply(text);
  }

  /** The message flies into the black hole as a streak of light. */
  function sendStreak() {
    if (prefersLessMotion()) return;
    streak.current?.animate(
      [
        { opacity: 0, transform: "translateY(0)" },
        { opacity: 1, offset: 0.2 },
        { opacity: 0.9, offset: 0.8 },
        { opacity: 0, transform: "translateY(-100%)" },
      ],
      { duration: 900, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)" },
    );
  }

  function chooseExample(text: string) {
    setDraft(text);
    messageBox.current?.focus();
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
    <section aria-label="Chat" className={cn("relative isolate flex min-w-0 flex-col max-lg:overflow-hidden lg:min-h-0", isEmpty && "lg:overflow-x-hidden lg:overflow-y-auto")}>
      {!isEmpty && (
        <BlackHole
          sizes="900px"
          className="absolute top-1/2 left-1/2 -z-10 hidden w-225 -translate-1/2 opacity-15 transition-opacity duration-1000 in-data-[mood=thinking]:opacity-40 in-data-[mood=working]:opacity-22 lg:block"
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 bottom-24 left-1/2 -z-10 max-lg:hidden"
      >
        <div ref={streak} className="flex h-full items-end opacity-0">
          <div className="-ml-0.5 h-28 w-1 rounded-full bg-linear-to-b from-primary to-transparent shadow-[0_-4px_18px_1px_var(--primary)]" />
        </div>
      </div>
      <header className="flex shrink-0 items-center justify-between gap-4 border-b px-4 py-1 edge-fade-x lg:px-6 lg:py-3">
        <h1 className="min-w-0 truncate text-base font-semibold">{title}</h1>
        <a
          href={`#${detailsId}`}
          className="shrink-0 py-3 text-sm text-primary underline-offset-4 hover:underline lg:hidden"
        >
          See ATOM&apos;s work
        </a>
      </header>

      <div
        className={cn(
          "px-4 lg:px-6",
          isEmpty ? "mt-auto pt-6 pb-3 lg:pt-0" : "flex-1 py-6 lg:min-h-0 lg:overflow-y-auto",
        )}
      >
        {isEmpty ? (
          <div className="flex animate-in flex-col items-center justify-center text-center duration-700 fade-in motion-reduce:animate-none">
            <BlackHole sizes="(min-width: 640px) 576px, 110vw" className="-my-4 w-[110vw] sm:w-144 lg:w-[min(36rem,100%+3rem,60dvh)]" />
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
                <ChatBubble
                  key={message.id}
                  message={message}
                  isComplete={!replying || message.id !== lastMessage?.id}
                />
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
            className="mx-auto mt-6 max-w-2xl animate-in rounded-lg border border-primary/50 bg-card/80 px-4 py-3 text-sm duration-300 fade-in slide-in-from-bottom-2 motion-reduce:animate-none"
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
        formRef={composer}
        textareaRef={messageBox}
        draft={draft}
        onDraftChange={setDraft}
        replying={replying}
        isCentred={isEmpty}
        onSend={send}
        onStop={() => controller.current?.abort()}
      />
      {isEmpty && (
        <ul aria-label="Example messages" className="mt-3 mb-auto flex animate-in flex-wrap justify-center gap-2 px-4 pb-6 lg:pb-20 duration-700 fade-in motion-reduce:animate-none">
          {examples.map((example) => (
            <li key={example}>
              <Button
                variant="outline"
                className="h-11 rounded-full px-4 font-normal lg:h-9"
                onClick={() => chooseExample(example)}
              >
                {example}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ChatBubble({ message, isComplete }: { message: ChatMessage; isComplete: boolean }) {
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
          fromUser && "max-w-[85%] rounded-2xl bg-muted/80 px-4 py-2.5",
        )}
      >
        {message.text}
      </p>
      {message.fileNames?.map((name, index) => (
        <span
          key={`${name}-${index}`}
          className="mt-1.5 flex max-w-[85%] items-center gap-2 rounded-lg bg-muted/80 px-3 py-1.5 text-sm"
        >
          <Paperclip aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
          <span className="truncate">{name}</span>
        </span>
      ))}
      {!fromUser && isComplete && (
        <div className="mt-1 -ml-2.5 flex self-start">
          <CopyButton text={message.text} />
          <ListenButton text={message.text} />
        </div>
      )}
    </li>
  );
}

function CopyButton({ text }: { text: string }) {
  const [result, setResult] = useState<"copied" | "failed" | null>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setResult("copied");
    } catch {
      setResult("failed");
    }
    setTimeout(() => setResult(null), 2000);
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      className="h-11 text-muted-foreground lg:h-7"
      onClick={copy}
    >
      {result === "copied" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      <span aria-live="polite">
        {result === "copied" ? "Copied" : result === "failed" ? "Couldn\u2019t copy" : "Copy"}
      </span>
    </Button>
  );
}

/** Reads the reply aloud with the computer's own voice. */
function ListenButton({ text }: { text: string }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const speech = useRef<SpeechSynthesisUtterance | null>(null);

  function stop() {
    if (!speech.current) return;
    speech.current = null;
    setIsPlaying(false);
    window.speechSynthesis.cancel();
  }

  // Be quiet after leaving the page.
  useEffect(() => stop, []);

  function play() {
    if (!("speechSynthesis" in window)) return;
    // Only one reply at a time. This also tells the other button it has ended.
    window.speechSynthesis.cancel();
    const current = new SpeechSynthesisUtterance(text);
    current.lang = document.documentElement.lang;
    const handleEnd = () => {
      if (speech.current !== current) return;
      speech.current = null;
      setIsPlaying(false);
    };
    current.onend = handleEnd;
    current.onerror = handleEnd;
    speech.current = current;
    setIsPlaying(true);
    window.speechSynthesis.speak(current);
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      className={cn("h-11 text-muted-foreground lg:h-7", isPlaying && "text-primary")}
      onClick={isPlaying ? stop : play}
    >
      {isPlaying ? <Square aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
      {isPlaying ? "Stop" : "Listen"}
    </Button>
  );
}
