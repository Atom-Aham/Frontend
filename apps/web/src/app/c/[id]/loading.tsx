import { Logo } from "@/components/atom/logo";

/** Shown for a moment while a conversation opens. */
export default function ConversationLoading() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8">
      <Logo animated className="text-2xl" />
      <p role="status" className="text-sm text-muted-foreground">
        Opening conversation…
      </p>
    </main>
  );
}
