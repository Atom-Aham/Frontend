"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { safeNextPath } from "@/lib/next-path";
import { cn } from "@/lib/utils";

const problems: Record<string, string> = {
  expired: "That sign-in took too long or was started in another browser. Please try again.",
  cancelled: "Sign-in wasn't finished. Nothing changed.",
  service: "ATOM's memory isn't answering right now. Try again in a moment.",
};

/** Leaves for the memory service's own sign-in page, which also creates accounts. */
export function SignInButton() {
  const params = useSearchParams();
  const [isLeaving, setIsLeaving] = useState(false);
  const problem = params.get("problem");

  return (
    <div className="mt-8 w-full max-w-xs space-y-3">
      {/* A normal link: it leaves this website, so Next.js must not load it ahead. */}
      <a
        href={`/auth/memory/start?next=${encodeURIComponent(safeNextPath(params.get("next")))}`}
        aria-disabled={isLeaving}
        className={cn(buttonVariants(), "h-11 w-full text-base", isLeaving && "pointer-events-none opacity-60")}
        onClick={() => {
          setIsLeaving(true);
          // In case the person comes back with the Back button.
          setTimeout(() => setIsLeaving(false), 8000);
        }}
      >
        {isLeaving ? "Opening…" : "Sign in or create an account"}
      </a>
      <p className="text-xs text-muted-foreground">
        Use the same ATOM account as in your AI apps.
      </p>
      {problem && (
        <p role="alert" className="text-sm text-destructive">
          {problems[problem] ?? problems.service}
        </p>
      )}
    </div>
  );
}
