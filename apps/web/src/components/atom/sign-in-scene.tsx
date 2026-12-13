"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Eclipse, type MoonPlace } from "@/components/atom/eclipse";
import { cn } from "@/lib/utils";

/**
 * The sign-in page's stage, one centred column: the logo, the eclipse, and
 * `children` (the sign-in card). The eclipse fills the screen behind them,
 * with its moon centred in the space kept for it, so nothing ever covers the
 * moon. The card rises in once the eclipse's opening flash has bloomed.
 */
export function SignInScene({ logo, children }: { logo: ReactNode; children: ReactNode }) {
  const space = useRef<HTMLDivElement>(null);
  const [moon, setMoon] = useState<MoonPlace | null>(null);
  const [isShown, setIsShown] = useState(false);

  useEffect(() => {
    const element = space.current;
    if (!element) return;
    const measure = () => {
      const box = element.getBoundingClientRect();
      // The moon takes about 70% of the space; its glow spreads past it.
      setMoon({ x: box.left + box.width / 2, y: box.top + box.height / 2, radius: box.height * 0.36 });
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(element);
    window.addEventListener("resize", measure);
    return () => {
      watch.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <main className="relative isolate flex min-h-dvh flex-1 flex-col items-center px-4 pt-7 pb-6">
      <Eclipse className="fixed inset-0 -z-10" moon={moon} onIntroDone={() => setIsShown(true)} />
      <div className="relative z-10 flex h-10 shrink-0 items-center">{logo}</div>
      {/* The eclipse's space: as tall as the screen allows. */}
      <div ref={space} aria-hidden="true" className="h-[clamp(9rem,calc(100dvh-33rem),26rem)] w-full shrink-0" />
      <div
        className={cn(
          "flex w-full justify-center transition-[opacity,translate] duration-1000 ease-out",
          isShown ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0",
        )}
      >
        {children}
      </div>
    </main>
  );
}
