import Image from "next/image";
import eclipse from "../../../public/eclipse.webp";

/**
 * Decoration only: a total eclipse filling the screen, its dark moon centred
 * so the page's content can sit inside it. The picture is sized by the moon:
 * `--moon` is the moon's width, and the moon is 1/3.9 of the picture's width.
 */
export function EclipseBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-black">
      <Image
        src={eclipse}
        alt=""
        priority
        placeholder="blur"
        sizes="(min-width: 640px) 2400px, 1600px"
        draggable={false}
        className="absolute top-1/2 left-1/2 h-auto w-[calc(var(--moon)*3.9)] max-w-none -translate-x-1/2 -translate-y-1/2 select-none motion-safe:animate-corona [--moon:clamp(29rem,62vh,33rem)]"
      />
    </div>
  );
}
