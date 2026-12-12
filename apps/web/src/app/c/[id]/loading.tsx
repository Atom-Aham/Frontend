/** Shown for a moment while a conversation opens. */
export default function ConversationLoading() {
  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <p role="status" className="text-sm text-muted-foreground">
        Opening conversation…
      </p>
    </main>
  );
}
