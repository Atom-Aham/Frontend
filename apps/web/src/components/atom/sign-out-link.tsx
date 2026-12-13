"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

/**
 * Who is signed in, and the way out. With real sign-in on, signing out ends
 * the session first.
 */
export function SignOutLink({ className }: { className?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    let isCurrent = true;
    // Read from this browser, so it costs nothing.
    void supabase.auth.getSession().then(({ data }) => {
      if (isCurrent) setEmail(data.session?.user.email ?? null);
    });
    return () => {
      isCurrent = false;
    };
  }, []);

  return (
    <div className="flex shrink-0 items-center gap-1 lg:flex-col lg:items-end">
      {email && (
        <p
          title={email}
          className="max-w-48 truncate px-3 text-xs text-muted-foreground max-lg:hidden"
        >
          {email}
        </p>
      )}
      <Link
        href="/sign-in"
        prefetch={false}
        aria-label={email ? `Sign out ${email}` : undefined}
        className={cn(className)}
        onClick={async (event) => {
          const supabase = getSupabase();
          if (!supabase) return;
          event.preventDefault();
          // Only here. Other devices stay signed in.
          await supabase.auth.signOut({ scope: "local" }).catch(() => {});
          router.push("/sign-in");
          router.refresh();
        }}
      >
        Sign out
      </Link>
    </div>
  );
}
