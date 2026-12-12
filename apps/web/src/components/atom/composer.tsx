"use client";

import { useId } from "react";
import { ArrowUp, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function Composer({
  textareaRef,
  draft,
  onDraftChange,
  replying,
  onSend,
  onStop,
}: {
  textareaRef: React.Ref<HTMLTextAreaElement>;
  draft: string;
  onDraftChange: (draft: string) => void;
  replying: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
}) {
  const noteId = useId();
  const text = draft.trim();

  function submit() {
    if (!text || replying) return;
    onSend(text);
    onDraftChange("");
  }

  return (
    <form
      className="relative border-t px-4 edge-fade-x py-3 lg:px-6"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="mx-auto max-w-2xl">
        <div className="flex items-end gap-2">
          <Textarea
            ref={textareaRef}
            aria-label="Message ATOM"
            aria-describedby={noteId}
            placeholder="Message ATOM"
            rows={1}
            value={draft}
            onChange={(event) => onDraftChange(event.target.value)}
            onKeyDown={(event) => {
              // Enter sends, Shift+Enter adds a line. isComposing covers typing
              // in languages where Enter picks a word.
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                submit();
              }
            }}
            className="max-h-40 min-h-11 resize-none py-2.5"
          />
          {replying ? (
            <Button
              key="stop"
              type="button"
              variant="outline"
              aria-label="Stop reply"
              className="size-11"
              onClick={onStop}
            >
              <Square aria-hidden="true" />
            </Button>
          ) : (
            <Button
              key="send"
              type="submit"
              disabled={!text}
              aria-label="Send message"
              className="size-11 disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"
            >
              <ArrowUp aria-hidden="true" />
            </Button>
          )}
        </div>
        <p id={noteId} className="mt-2 text-xs text-muted-foreground">
          This is a preview. Replies are pretend, and new messages aren&apos;t saved.
        </p>
      </div>
    </form>
  );
}
