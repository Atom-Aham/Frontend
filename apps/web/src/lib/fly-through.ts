/** When the screen is dark and the next page can open. */
export const FLIGHT_MS = 1400;
const ARRIVAL_MS = 1000;
/** Show the page after this long, even if nothing called `land`. */
const LONGEST_WAIT_MS = 8000;

let cover: HTMLElement | null = null;

/**
 * Stars rush past as if you fly into `centre`, and the screen goes dark. It stays
 * dark until the next page calls `land`, so slow loading never shows.
 */
export function flyThrough(centre: { x: number; y: number }) {
  cover?.remove();
  const { innerWidth: width, innerHeight: height } = window;
  const scene = document.createElement("div");
  scene.setAttribute("aria-hidden", "true");
  scene.className = "pointer-events-none fixed inset-0 z-50";
  const darkness = document.createElement("div");
  darkness.className = "absolute inset-0 bg-background will-change-[opacity]";
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.className = "absolute inset-0 size-full";
  scene.append(darkness, canvas);
  document.body.append(scene);
  cover = scene;

  darkness.animate([{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }], {
    duration: FLIGHT_MS,
    fill: "both",
    easing: "linear",
  });
  canvas.animate([{ opacity: 1 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], {
    duration: FLIGHT_MS,
    fill: "both",
  });
  setTimeout(() => lift(scene), LONGEST_WAIT_MS);
  drawStars(canvas, centre);
}

/** The next page is ready, so fade it in. Does nothing without a flight. */
export function land() {
  const scene = cover;
  if (!scene) return;
  // Wait until the new page has really been drawn.
  requestAnimationFrame(() => setTimeout(() => lift(scene), 60));
}

function lift(scene: HTMLElement) {
  if (cover !== scene) return;
  cover = null;
  const fade = scene.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: ARRIVAL_MS,
    easing: "ease-in-out",
    fill: "forwards",
  });
  fade.onfinish = () => scene.remove();
}

function drawStars(canvas: HTMLCanvasElement, centre: { x: number; y: number }) {
  const pen = canvas.getContext("2d");
  if (!pen) return;
  const { width, height } = canvas;
  const reach = Math.hypot(width, height);
  // Fewer stars on phones, so the flight stays smooth.
  const stars = Array.from({ length: width < 640 ? 80 : 170 }, (_, index) => {
    const angle = Math.random() * Math.PI * 2;
    return {
      x: Math.cos(angle),
      y: Math.sin(angle),
      offset: (0.02 + Math.random() * 0.4) * reach,
      depth: 0.15 + Math.random() * 1.6,
      color: index % 3 === 0 ? "rgb(255 196 130)" : "rgb(235 238 255)",
    };
  });
  let startedAt = 0;
  pen.lineCap = "round";

  function draw(now: number) {
    if (!pen) return;
    startedAt ||= now;
    const progress = Math.min((now - startedAt) / FLIGHT_MS, 1);
    pen.clearRect(0, 0, width, height);
    pen.globalAlpha = Math.min(1, progress * 3) * 0.8;

    // Slow at first, then faster and faster. Longer tails show the speed.
    const travelled = progress ** 3 * 1.5;
    const tail = 0.004 + progress ** 2 * 0.12;
    for (const { x, y, offset, depth, color } of stars) {
      const distance = depth - travelled;
      if (distance <= 0.03) continue;
      const near = offset / distance;
      const far = offset / (distance + tail);
      if (far > reach) continue;
      pen.strokeStyle = color;
      pen.lineWidth = Math.min(3, 0.8 / distance);
      pen.beginPath();
      pen.moveTo(centre.x + x * far, centre.y + y * far);
      pen.lineTo(centre.x + x * near, centre.y + y * near);
      pen.stroke();
    }
    if (progress < 1) requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}
