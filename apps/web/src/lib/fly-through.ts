/** How long the flight takes before the next page should open. */
export const FLIGHT_MS = 1200;
const FADE_MS = 900;

/**
 * Stars rush past as if you fly into `centre`, ending in a warm glow that hides
 * the change of page. It draws on top of everything and cleans up after itself.
 */
export function flyThrough(centre: { x: number; y: number }) {
  const canvas = document.createElement("canvas");
  const pen = canvas.getContext("2d");
  if (!pen) return;
  const { innerWidth: width, innerHeight: height } = window;
  const sharpness = Math.min(window.devicePixelRatio, 1.5);
  canvas.width = width * sharpness;
  canvas.height = height * sharpness;
  canvas.setAttribute("aria-hidden", "true");
  canvas.className = "pointer-events-none fixed inset-0 z-50 size-full";
  document.body.append(canvas);
  pen.scale(sharpness, sharpness);
  pen.lineCap = "round";

  const reach = Math.hypot(width, height);
  // Fewer stars on phones, so the flight stays smooth.
  const stars = Array.from({ length: width < 640 ? 90 : 220 }, () => ({
    angle: Math.random() * Math.PI * 2,
    offset: (0.02 + Math.random() * 0.4) * reach,
    depth: 0.15 + Math.random() * 1.6,
    tint: Math.random() < 0.3 ? "255 196 130" : "235 238 255",
  }));
  const startedAt = performance.now();

  function draw(now: number) {
    if (!pen || !canvas.isConnected) return;
    const progress = Math.min(Math.max((now - startedAt) / FLIGHT_MS, 0), 1);
    pen.clearRect(0, 0, width, height);

    // Slow at first, then faster and faster. Longer tails show the speed.
    const travelled = progress ** 3 * 1.7;
    const tail = 0.004 + progress ** 2 * 0.12;
    for (const star of stars) {
      const depth = star.depth - travelled;
      if (depth <= 0.03) continue;
      const near = star.offset / depth;
      const far = star.offset / (depth + tail);
      const x = Math.cos(star.angle);
      const y = Math.sin(star.angle);
      pen.strokeStyle = `rgb(${star.tint} / ${Math.min(1, progress * 4) * 0.8})`;
      pen.lineWidth = Math.min(3, 0.8 / depth);
      pen.beginPath();
      pen.moveTo(centre.x + x * far, centre.y + y * far);
      pen.lineTo(centre.x + x * near, centre.y + y * near);
      pen.stroke();
    }

    const glow = Math.max(0, (progress - 0.6) / 0.4);
    if (glow > 0) {
      const light = pen.createRadialGradient(centre.x, centre.y, 0, centre.x, centre.y, reach * 0.8);
      light.addColorStop(0, `rgb(255 190 115 / ${glow})`);
      light.addColorStop(0.25, `rgb(150 75 25 / ${glow})`);
      light.addColorStop(1, `rgb(5 4 7 / ${glow})`);
      pen.fillStyle = light;
      pen.fillRect(0, 0, width, height);
    }
    if (progress < 1) requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);

  canvas.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: FADE_MS,
    delay: FLIGHT_MS + 150,
    easing: "ease-out",
    fill: "forwards",
  });
  setTimeout(() => canvas.remove(), FLIGHT_MS + 150 + FADE_MS);
}
