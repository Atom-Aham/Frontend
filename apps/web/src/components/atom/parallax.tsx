"use client";

import { useEffect, useRef } from "react";

/** Everything that moves with the mouse, with how many pixels it may shift. */
const layers = new Map<HTMLElement, number>();
const target = { x: 0, y: 0 };
const current = { x: 0, y: 0 };
let frame = 0;
let lastFrame = 0;

/**
 * Shifts its content a little when the mouse moves. Near things shift more than
 * far ones, which makes the scene feel deep. Touch screens and people who asked
 * for less motion get a still scene.
 */
export function Parallax({
  pixels,
  className,
  children,
}: {
  pixels: number;
  className?: string;
  children: React.ReactNode;
}) {
  const element = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = element.current;
    if (!layer) return;
    if (layers.size === 0) window.addEventListener("pointermove", handleMove);
    layers.set(layer, pixels);
    place(layer, pixels);
    return () => {
      layers.delete(layer);
      if (layers.size > 0) return;
      window.removeEventListener("pointermove", handleMove);
      cancelAnimationFrame(frame);
      frame = 0;
    };
  }, [pixels]);

  return (
    <div ref={element} className={className}>
      {children}
    </div>
  );
}

function handleMove(event: PointerEvent) {
  if (event.pointerType !== "mouse") return;
  const isStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // From -1 to 1, with 0 in the middle of the window.
  target.x = isStill ? 0 : (event.clientX / window.innerWidth) * 2 - 1;
  target.y = isStill ? 0 : (event.clientY / window.innerHeight) * 2 - 1;
  if (frame !== 0) return;
  lastFrame = performance.now();
  frame = requestAnimationFrame(follow);
}

/** Glides towards the mouse, and stops working once it's there. */
function follow(now: number) {
  const seconds = Math.min(Math.max(now - lastFrame, 0), 100) / 1000;
  lastFrame = now;
  const step = 1 - Math.exp(-seconds / 0.25);
  current.x += (target.x - current.x) * step;
  current.y += (target.y - current.y) * step;
  layers.forEach((pixels, layer) => place(layer, pixels));

  const distance = Math.abs(target.x - current.x) + Math.abs(target.y - current.y);
  frame = distance > 0.002 ? requestAnimationFrame(follow) : 0;
}

function place(layer: HTMLElement, pixels: number) {
  layer.style.translate = `${(-current.x * pixels).toFixed(2)}px ${(-current.y * pixels).toFixed(2)}px`;
}
