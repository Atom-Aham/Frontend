import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { BlackHole } from "@/components/atom/black-hole";
import { Logo } from "@/components/atom/logo";
import { SignInForm } from "@/components/atom/sign-in-form";
import { buttonVariants } from "@/components/ui/button";
import { NEW_CONVERSATION_PATH } from "@/lib/paths";
import { supabaseSettings } from "@/lib/supabase/settings";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Sign in" };

/** Until Supabase is set up, the button only opens the chat. */
export default function SignInPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center overflow-hidden px-4 py-12 text-center">
      <Logo animated className="text-2xl" />
      <BlackHole
        sizes="(min-width: 640px) 608px, 130vw"
        className="-my-6 w-[130vw] sm:w-152"
      />
      <h1 className="text-2xl font-semibold tracking-tight text-balance">
        Think it through with ATOM
      </h1>
      <p className="mt-2 max-w-sm text-balance text-muted-foreground">
        Chat about your goal while ATOM does the research in the background.
      </p>
      {supabaseSettings ? (
        <Suspense>
          <SignInForm />
        </Suspense>
      ) : (
        <PretendSignIn />
      )}
    </main>
  );
}

function PretendSignIn() {
  return (
    <>
      <Link
        href={NEW_CONVERSATION_PATH}
        className={cn(buttonVariants(), "mt-8 h-11 w-full max-w-xs text-base")}
      >
        Sign in
      </Link>
      <p className="mt-3 text-sm text-muted-foreground">
        This is a preview, so you don&apos;t need an account.
      </p>
      <p className="mt-6 text-xs text-muted-foreground/70">
        Demo sign-in: Supabase isn&apos;t set up yet.
      </p>
    </>
  );
}
