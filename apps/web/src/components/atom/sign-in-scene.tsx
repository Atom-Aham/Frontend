"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BlackHole } from "@/components/atom/black-hole";
import { holdBlackHole } from "@/components/atom/black-hole-renderer";
import { Logo } from "@/components/atom/logo";
import { buttonVariants } from "@/components/ui/button";
import { FLIGHT_MS, flyThrough } from "@/lib/fly-through";
import { cn } from "@/lib/utils";
import { NEW_CONVERSATION_ID } from "@/mocks";

const chatUrl = `/c/${NEW_CONVERSATION_ID}`;

/**
 * Starts far away from the black hole and drifts closer. "Sign in" flies into
 * it. Without the flight, the button is an ordinary link to the chat.
 */
export function SignInScene() {
  const router = useRouter();
  const blackHole = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [isFlying, setIsFlying] = useState(false);

  // Next.js keeps this page alive in the background. Reset it for the next visit.
  useLayoutEffect(
    () => () => {
      clearTimeout(timer.current);
      holdBlackHole(false);
      setIsFlying(false);
    },
    [],
  );

  function fly(event: React.MouseEvent) {
    const opensNewTab = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    const wantsLessMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (opensNewTab || wantsLessMotion || !blackHole.current) return;
    event.preventDefault();
    if (isFlying) return;

    // Set first, so the chat opens even if the flight can't be drawn.
    timer.current = setTimeout(() => router.push(chatUrl), FLIGHT_MS);
    setIsFlying(true);
    holdBlackHole(true);
    const { left, top, width, height } = blackHole.current.getBoundingClientRect();
    flyThrough({ x: left + width / 2, y: top + height / 2 });
  }

  const textStyle = cn("transition-opacity duration-500", isFlying && "opacity-0");

  return (
    <main className="flex flex-1 flex-col items-center justify-center overflow-hidden px-4 py-12 text-center">
      <div className={textStyle}>
        <Logo animated className="text-2xl" />
      </div>
      <div
        ref={blackHole}
        className={cn(
          "-my-6",
          // Only the moving disk grows. The pictures behind it fade away.
          isFlying &&
            "[&_canvas]:scale-1400 [&_canvas]:transition-[scale] [&_canvas]:duration-1400 [&_canvas]:ease-[cubic-bezier(0.6,0,0.85,0.35)] [&_img]:opacity-0 [&_img]:duration-300",
        )}
      >
        <BlackHole
          sizes="(min-width: 640px) 608px, 130vw"
          className="w-[130vw] animate-in will-change-[scale,transform,opacity] duration-[5s] ease-in-out fade-in zoom-in-15 motion-reduce:animate-none sm:w-152"
        />
      </div>
      <div className={cn("flex w-full flex-col items-center", textStyle)}>
        <h1 className="text-2xl font-semibold tracking-tight text-balance">
          Think it through with ATOM
        </h1>
        <p className="mt-2 max-w-sm text-balance text-muted-foreground">
          Chat about your goal while ATOM does the research in the background.
        </p>
        <Link
          href={chatUrl}
          onClick={fly}
          className={cn(buttonVariants(), "mt-8 h-11 w-full max-w-xs text-base")}
        >
          Sign in
        </Link>
        <p className="mt-3 text-sm text-muted-foreground">
          This is a preview, so you don&apos;t need an account.
        </p>
      </div>
    </main>
  );
}
