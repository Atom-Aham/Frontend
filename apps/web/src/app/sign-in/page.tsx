import type { Metadata } from "next";
import Link from "next/link";
import { BlackHole } from "@/components/atom/black-hole";
import { Logo } from "@/components/atom/logo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { NEW_CONVERSATION_ID } from "@/mocks";

export const metadata: Metadata = { title: "Sign in" };

/** Not a real sign-in yet: the button only opens the chat. */
export default function SignInPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center overflow-hidden px-4 py-12 text-center">
      <Logo animated className="text-2xl" />
      <BlackHole
        sizes="(min-width: 640px) 608px, 130vw"
        className="-my-6 w-[130vw] animate-in duration-1000 fade-in motion-reduce:animate-none sm:w-152"
      />
      <h1 className="text-2xl font-semibold tracking-tight text-balance">
        Think it through with ATOM
      </h1>
      <p className="mt-2 max-w-sm text-balance text-muted-foreground">
        Chat about your goal while ATOM does the research in the background.
      </p>
      <Link
        href={`/c/${NEW_CONVERSATION_ID}`}
        className={cn(buttonVariants(), "mt-8 h-11 w-full max-w-xs text-base")}
      >
        Sign in
      </Link>
      <p className="mt-3 text-sm text-muted-foreground">
        This is a preview, so you don&apos;t need an account.
      </p>
    </main>
  );
}
