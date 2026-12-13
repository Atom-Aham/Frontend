"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getSupabase } from "@/lib/supabase/client";

/** Real sign-in: Supabase emails a link, so there is no password to remember. */
export function SignInForm() {
  const hasBadLink = useSearchParams().get("problem") === "link";
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "busy" | "sent" | "failed">("idle");

  async function sendLink() {
    setStatus("busy");
    try {
      const result = await getSupabase()?.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });
      setStatus(result && !result.error ? "sent" : "failed");
    } catch {
      setStatus("failed");
    }
  }

  if (status === "sent") {
    return (
      <div role="status" className="mt-8 max-w-xs">
        <p className="font-medium">Check your email</p>
        <p className="mt-1 text-muted-foreground">
          We sent a link to {email}. Open it in this browser to sign in.
        </p>
        <Button variant="ghost" className="mt-3 h-11" onClick={() => setStatus("idle")}>
          Use another email
        </Button>
      </div>
    );
  }

  const problem =
    status === "failed"
      ? "We couldn't send the link. Wait a minute and try again."
      : hasBadLink && status === "idle"
        ? "That link didn't work. It may be too old. Ask for a new one."
        : null;

  return (
    <form
      className="mt-8 w-full max-w-xs space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        void sendLink();
      }}
    >
      <Input
        type="email"
        required
        autoComplete="email"
        aria-label="Your email"
        placeholder="Your email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        className="h-11 text-center"
      />
      <Button type="submit" className="h-11 w-full text-base" disabled={status === "busy"}>
        {status === "busy" ? "Sending…" : "Email me a sign-in link"}
      </Button>
      {problem && (
        <p role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      )}
    </form>
  );
}
