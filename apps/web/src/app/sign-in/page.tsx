import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/atom/logo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Sign in" };

/** Not a real sign-in yet: the button only opens the home page. */
export default function SignInPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-16">
      <Logo />
      <h1 className="mt-8 text-2xl font-semibold tracking-tight">Think it through with ATOM</h1>
      <p className="mt-2 text-muted-foreground">
        Chat about your goal while ATOM does the research in the background.
      </p>
      <Link href="/" className={cn(buttonVariants(), "mt-8 h-11 text-base")}>
        Sign in
      </Link>
      <p className="mt-3 text-sm text-muted-foreground">
        This is a preview, so you don&apos;t need an account.
      </p>
    </main>
  );
}
