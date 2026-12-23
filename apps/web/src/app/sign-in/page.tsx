import { Suspense } from "react";
import type { Metadata } from "next";
import { BlackHole } from "@/components/atom/black-hole";
import { Logo } from "@/components/atom/logo";
import { SpaceScene } from "@/components/atom/space-scene";
import { SignInButton } from "@/components/memory/sign-in-button";

export const metadata: Metadata = { title: "Sign in" };

/** The memory service asks for the email and password on its own page, so this one never sees them. */
export default function SignInPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center overflow-hidden px-4 py-12 text-center">
      <SpaceScene />
      {/* A soft shade behind the words, so they stay easy to read over space. */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-[4] bg-[radial-gradient(ellipse_34rem_26rem_at_50%_68%,rgb(0_0_0/0.55),transparent)]"
      />
      <Logo animated className="text-2xl" />
      <BlackHole
        isFull
        sizes="(min-width: 640px) 608px, 130vw"
        className="-my-6 w-[130vw] sm:w-152"
      />
      <h1 className="text-2xl font-semibold tracking-tight text-balance">One memory for every AI you use</h1>
      <p className="mt-2 max-w-sm text-balance text-muted-foreground">
        See, change and share what your AI apps remember about you.
      </p>
      <Suspense>
        <SignInButton />
      </Suspense>
    </main>
  );
}
