import { cn } from "@/lib/utils";

/** Placed once in the layout. Pages that Next.js hides can't supply it reliably. */
export function LogoGradient() {
  return (
    <svg aria-hidden="true" className="absolute size-0">
      <linearGradient id="atom-glow" x1="3" y1="24" x2="45" y2="24" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#fff3d6" />
        <stop offset="0.45" stopColor="#ffb65c" />
        <stop offset="1" stopColor="#c4561a" />
      </linearGradient>
    </svg>
  );
}

const glow = "url(#atom-glow)";

/** Set `animated` to keep the electron moving. Otherwise it moves on hover. */
export function Logo({ className, animated = false }: { className?: string; animated?: boolean }) {
  return (
    <span className={cn("group/logo inline-flex items-center gap-2.5", className)}>
      <LogoMark animated={animated} className="size-[2em]" />
      <span className="font-wordmark tracking-[0.18em]">ATOM</span>
    </span>
  );
}

/** A black hole as the atom's core: a glowing disk, and one electron in orbit. */
function LogoMark({ className, animated }: { className?: string; animated: boolean }) {
  return (
    <svg viewBox="0 0 48 48" className={cn("shrink-0 overflow-visible", className)} aria-hidden="true">
      <g fill="none" strokeLinecap="round">
        {/* Behind the core */}
        <path d="M3 24a21 7 0 0 1 42 0" transform="rotate(58 24 24)" stroke="#9ccfff" strokeWidth="1.5" opacity="0.5" />
        <path d="M3 24a21 5.5 0 0 1 42 0" transform="rotate(-18 24 24)" stroke={glow} strokeWidth="2.5" />
        {/* The core */}
        <circle cx="24" cy="24" r="9.5" fill="#050507" stroke={glow} strokeWidth="2.5" />
        {/* In front of the core */}
        <path d="M3 24a21 5.5 0 0 0 42 0" transform="rotate(-18 24 24)" stroke={glow} strokeWidth="3.5" />
        <path d="M3 24a21 7 0 0 0 42 0" transform="rotate(58 24 24)" stroke="#9ccfff" strokeWidth="1.5" />
      </g>
      <g transform="rotate(58 24 24)">
        <circle
          r="3"
          fill="#d9edff"
          className={cn(
            "electron",
            animated
              ? "motion-safe:animate-orbit"
              : "motion-safe:group-hover/logo:animate-orbit",
          )}
        />
      </g>
    </svg>
  );
}
