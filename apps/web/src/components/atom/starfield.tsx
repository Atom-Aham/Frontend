import { cn } from "@/lib/utils";

const STAR_COUNT = 110;

/** The same stars on every visit. Placed by a fixed formula, not at random. */
const stars = Array.from({ length: STAR_COUNT }, (_, index) => {
  const size = spread(index, 3);
  return {
    x: `${(spread(index, 1) * 100).toFixed(2)}%`,
    y: `${(spread(index, 2) * 100).toFixed(2)}%`,
    radius: (0.4 + size ** 6 * 1.1).toFixed(2),
    opacity: (0.15 + size ** 3 * 0.6).toFixed(2),
    twinkles: index % 9 === 0,
  };
});

/** The night sky behind every page. */
export function Starfield() {
  return (
    <svg aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 size-full">
      {stars.map((star, index) => (
        <circle
          key={index}
          cx={star.x}
          cy={star.y}
          r={star.radius}
          opacity={star.opacity}
          className={cn(
            "fill-foreground",
            star.twinkles && "motion-safe:animate-twinkle",
            // Small screens are mostly text, so show only a third of the stars.
            index % 3 !== 0 && "max-sm:hidden",
          )}
          style={star.twinkles ? { animationDelay: `${-(index % 7)}s` } : undefined}
        />
      ))}
    </svg>
  );
}

/** A number from 0 to 1 that looks random but never changes. */
function spread(index: number, salt: number): number {
  let value = Math.imul(index + 1, 374761393) + Math.imul(salt, 668265263);
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
}
