"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { startBlackHole } from "@/components/atom/black-hole-renderer";
import { Parallax } from "@/components/atom/parallax";
import { cn } from "@/lib/utils";
import picture from "../../../public/black-hole.webp";

/**
 * Decoration only. Shows a still picture first, then swaps in the moving one.
 * If the device can't draw the moving one, the picture stays and its glow pulses.
 * If the user asked their device for less motion, the picture stays still.
 */
export function BlackHole({ className, sizes }: { className?: string; sizes: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let stop: (() => void) | null = null;

    function turnOff() {
      stop?.();
      stop = null;
      container.current?.querySelector("canvas")?.remove();
      setMoving(false);
    }
    function update() {
      turnOff();
      if (reducedMotion.matches || !container.current) return;
      // A stopped canvas can't be started again, so make a new one each time.
      const canvas = document.createElement("canvas");
      canvas.className = "absolute inset-0 size-full animate-in fade-in duration-1000";
      stop = startBlackHole(canvas, turnOff);
      if (!stop) return;
      container.current.append(canvas);
      setMoving(true);
    }

    update();
    reducedMotion.addEventListener("change", update);
    return () => {
      reducedMotion.removeEventListener("change", update);
      turnOff();
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none relative max-w-none select-none", className)}
    >
      <Parallax pixels={16}>
        <div ref={container} className="relative">
          {/* Behind the moving disk, the same picture blurred becomes its glow. */}
          <Image
            src={picture}
            alt=""
            sizes={sizes}
            loading="eager"
            draggable={false}
            className={cn("h-auto w-full transition-[opacity,filter] duration-1000", moving ? "opacity-45 blur-xl" : "motion-safe:animate-glow")}
          />
        </div>
      </Parallax>
    </div>
  );
}
