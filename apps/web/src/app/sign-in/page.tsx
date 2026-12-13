import { Suspense } from "react";
import type { Metadata } from "next";
import { EclipseBackdrop } from "@/components/atom/eclipse-backdrop";
import { Logo } from "@/components/atom/logo";
import { SignInForm } from "@/components/atom/sign-in-form";
import { supabaseSettings } from "@/lib/supabase/settings";

export const metadata: Metadata = { title: "Sign in" };

/**
 * Signing in, inside a total eclipse.
 * Until Supabase is set up, signing in is pretend and any email works.
 */
export default function SignInPage() {
  return (
    <main className="relative isolate flex flex-1 flex-col items-center justify-center overflow-hidden px-4 py-24 text-center">
      <EclipseBackdrop />
      <Logo animated className="absolute top-8 text-2xl sm:top-10" />
      {/* Sits inside the eclipse's dark moon. */}
      <div className="flex w-full max-w-xs flex-col items-center">
        <h1 className="text-2xl font-semibold tracking-tight text-balance">
          Think it through with ATOM
        </h1>
        <p className="mt-2 text-balance text-muted-foreground">
          Chat about your goal while ATOM does the research in the background.
        </p>
        <Suspense>
          <SignInForm isDemo={!supabaseSettings} />
        </Suspense>
      </div>
      {!supabaseSettings && (
        <p className="absolute bottom-6 px-4 text-xs text-muted-foreground/70">
          Demo mode: Supabase isn&apos;t connected yet, so no email is sent.
        </p>
      )}
    </main>
  );
}
