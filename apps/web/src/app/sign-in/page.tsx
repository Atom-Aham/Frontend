import { Suspense } from "react";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Logo } from "@/components/atom/logo";
import { SignInForm } from "@/components/atom/sign-in-form";
import { SignInScene } from "@/components/atom/sign-in-scene";
import { supabaseSettings } from "@/lib/supabase/settings";

export const metadata: Metadata = { title: "Sign in" };

const inter = Inter({ subsets: ["latin"] });

/**
 * Signing in, beside a live eclipse.
 * Until Supabase is set up, signing in is pretend and any email works.
 */
export default function SignInPage() {
  return (
    <SignInScene logo={<Logo animated className="text-xl lg:text-2xl" />}>
      <section
        className={`${inter.className} w-full max-w-[25rem] rounded-2xl border border-white/12 bg-black/45 px-8 py-7 text-center shadow-[0_30px_80px_-20px_rgb(0_0_0/0.8),inset_0_1px_0_rgb(255_255_255/0.08)] backdrop-blur-xl sm:px-10`}
      >
        <h1 className="text-2xl font-semibold tracking-tight text-balance">
          Think it through with ATOM
        </h1>
        <p className="mt-2 text-balance text-muted-foreground">
          Chat about your goal while ATOM does the research in the background.
        </p>
        <Suspense>
          <SignInForm isDemo={!supabaseSettings} />
        </Suspense>
        {!supabaseSettings && (
          <p className="mt-5 text-xs text-muted-foreground/70">
            Demo mode: Supabase isn&apos;t connected yet, so no email is sent.
          </p>
        )}
      </section>
    </SignInScene>
  );
}
