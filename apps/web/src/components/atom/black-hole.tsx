import Image from "next/image";
import { cn } from "@/lib/utils";
import picture from "../../../public/black-hole.webp";

/** Decoration only. The dark centre hides the stars behind it. */
export function BlackHole({ className, sizes }: { className?: string; sizes: string }) {
  return (
    <Image
      src={picture}
      alt=""
      sizes={sizes}
      loading="eager"
      draggable={false}
      className={cn("pointer-events-none h-auto max-w-none select-none", className)}
    />
  );
}
