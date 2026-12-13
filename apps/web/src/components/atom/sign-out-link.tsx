"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase/client";

/** Goes to the sign-in page. With real sign-in on, it ends the session first. */
export function SignOutLink({ className }: { className?: string }) {
  const router = useRouter();
  return (
    <Link
      href="/sign-in"
      prefetch={false}
      className={className}
      onClick={async (event) => {
        const supabase = getSupabase();
        if (!supabase) return;
        event.preventDefault();
        // Only here. Other devices stay signed in.
        await supabase.auth.signOut({ scope: "local" }).catch(() => {});
        router.push("/sign-in");
      }}
    >
      Sign out
    </Link>
  );
}
