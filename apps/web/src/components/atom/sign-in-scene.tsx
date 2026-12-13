"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Eclipse } from "@/components/atom/eclipse";
import { cn } from "@/lib/utils";

/** On wide screens the eclipse sits left of centre; on narrow ones, at the top. */
const WIDE = "(min-width: 1024px)";

/**
 * The sign-in page's stage: a live eclipse filling the screen, and `children`
 * (the sign-in card) beside it on wide screens or under it on phones. The card
 * rises in once the eclipse's opening flash has bloomed.
 */
export function SignInScene({ logo, children }: { logo: ReactNode; children: ReactNode }) {
  const [isWide, setIsWide] = useState(true);
  const [isShown, setIsShown] = useState(false);

  useEffect(() => {
    const wide = window.matchMedia(WIDE);
    const update = () => setIsWide(wide.matches);
    update();
    wide.addEventListener("change", update);
    return () => wide.removeEventListener("change", update);
  }, []);

  return (
    <main className="relative isolate flex min-h-dvh flex-1 flex-col lg:flex-row lg:items-center">
      <Eclipse
        className="fixed inset-0 -z-10"
        x={isWide ? 0.36 : 0.5}
        y={isWide ? 0.5 : 0.2}
        size={isWide ? 0.4 : 0.36}
        onIntroDone={() => setIsShown(true)}
      />
      <div className="absolute top-7 left-1/2 -translate-x-1/2 lg:left-10 lg:translate-x-0">{logo}</div>
      {/* Keeps the eclipse's space free: the top part on phones, the left part on wide screens. */}
      <div aria-hidden="true" className="h-[40dvh] shrink-0 lg:h-auto lg:flex-1" />
      <div
        className={cn(
          "flex justify-center px-4 pb-10 transition-[opacity,translate] duration-1000 ease-out lg:w-[min(46vw,40rem)] lg:pb-0",
          isShown ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0",
        )}
      >
        {children}
      </div>
    </main>
  );
}
