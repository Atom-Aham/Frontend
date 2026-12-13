"use client";

import { useEffect, useRef } from "react";
import { flare } from "@/lib/space";

/**
 * Deep space behind the sign-in page, drawn on one canvas: three layers of
 * drifting stars, faint dust clouds, fine dust, a few tumbling asteroids and
 * now and then a shooting star. Stars and dust that pass near the black hole
 * bend around it, the way its gravity bends light, and some dust is pulled in.
 *
 * The black hole is found by `[data-black-hole]`. Everything rests while the
 * tab is hidden; people who asked for less motion get one still picture.
 */
export function SpaceScene() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    return startSpace(element);
  }, []);

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-[5] size-full"
    />
  );
}

type Star = { x: number; y: number; size: number; light: number; twinkle: number; layer: number };
type Mote = { x: number; y: number; vx: number; vy: number; size: number; light: number; falling: boolean };
type Rock = {
  x: number; y: number; vx: number; vy: number; size: number;
  angle: number; spin: number; shape: number[]; depth: number;
  craters: [number, number, number][];
  /** Caught by the black hole: it will be pulled in and swallowed. */
  doomed: boolean;
  /** Shrinks towards 0 as a doomed rock falls in. */
  scale: number;
};
type Streak = {
  x: number; y: number; vx: number; vy: number; age: number; life: number; length: number;
  /** A dying star: brighter, and it collapses at the end of its path. */
  dying: boolean;
};
/** What's left for a moment after a rock is swallowed: a flash and crumbs circling in. */
type Swallow = { x: number; y: number; age: number; crumbs: [number, number, number][] };

/** How long a swallowed rock's flash and crumbs last, in seconds. */
const SWALLOW_SECONDS = 0.9;

type Collapse = { x: number; y: number; age: number; sparks: [number, number][] };

/** How long a dying star takes to flare, shrink to a point and fade, in seconds. */
const COLLAPSE_SECONDS = 1.3;

/** Each star layer's drift speed, in screen widths per minute. Fast enough
 * that the movement shows within a second, the near layer fastest. */
const LAYERS = [
  { count: 260, speed: 0.22, size: [0.35, 0.8], light: [0.25, 0.55] },
  { count: 120, speed: 0.45, size: [0.6, 1.1], light: [0.4, 0.75] },
  { count: 40, speed: 0.9, size: [0.9, 1.6], light: [0.6, 1] },
] as const;

function startSpace(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const ctx = context;
  const isStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isSmall = window.matchMedia("(max-width: 640px)").matches;
  const amount = isSmall ? 0.45 : 1;
  const random = seeded(7);

  let width = 0;
  let height = 0;
  let density = 1;
  let hole = { x: 0, y: 0, radius: 0 };
  let stars: Star[] = [];
  let motes: Mote[] = [];
  let rocks: Rock[] = [];
  let streaks: Streak[] = [];
  let collapses: Collapse[] = [];
  let swallows: Swallow[] = [];
  let clouds: { canvas: HTMLCanvasElement; x: number; y: number; vx: number; size: number }[] = [];
  let nextStreak = 2.5;
  let frame = 0;
  let last = performance.now();

  function resize() {
    density = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    ctx.setTransform(density, 0, 0, density, 0, 0);
    ctx.imageSmoothingQuality = "high";
    findHole();
    if (!stars.length) populate();
  }

  function findHole() {
    const box = document.querySelector("[data-black-hole]")?.getBoundingClientRect();
    if (!box) return;
    // The hole's shadow, measured on the picture: centred, about a ninth as wide.
    hole = { x: box.left + box.width / 2, y: box.top + box.height * 0.5, radius: box.width * 0.11 };
  }

  function populate() {
    stars = LAYERS.flatMap((layer, index) =>
      Array.from({ length: Math.round(layer.count * amount) }, () => ({
        x: random(),
        y: random(),
        size: between(layer.size, random()),
        light: between(layer.light, random()),
        twinkle: random() < 0.25 ? random() * Math.PI * 2 : -1,
        layer: index,
      })),
    );
    motes = Array.from({ length: Math.round(90 * amount) }, () => newMote(true));
    rocks = Array.from({ length: isSmall ? 3 : 8 }, (_, index) => newRock(index, true));
    clouds = Array.from({ length: 4 }, (_, index) => ({
      canvas: cloud(index),
      x: random(),
      y: 0.15 + random() * 0.7,
      vx: (random() - 0.5) * 0.004,
      size: 0.5 + random() * 0.5,
    }));
  }

  function newMote(anywhere: boolean): Mote {
    const falling = random() < 0.35;
    return {
      x: anywhere ? random() * width : -10,
      y: random() * height,
      vx: 3 + random() * 6,
      vy: (random() - 0.5) * 2,
      size: 0.4 + random() * 1.1,
      light: 0.08 + random() * 0.25,
      falling,
    };
  }

  function newRock(index: number, anywhere: boolean): Rock {
    const depth = 0.35 + random() * 0.65;
    const speed = (10 + random() * 22) * depth;
    let x: number;
    let y: number;
    let vx: number;
    let vy: number;
    let doomed: boolean;
    if (anywhere && index < 3 && hole.radius > 0) {
      // Three start close to the black hole, above or beside it, and get pulled in.
      const angle = -Math.PI * (0.05 + random() * 0.9);
      const distance = hole.radius * (3.2 + random() * 2.5);
      x = hole.x + Math.cos(angle) * distance;
      y = hole.y + Math.sin(angle) * distance * 0.8;
      vx = -Math.sin(angle) * speed;
      vy = Math.cos(angle) * speed * 0.5;
      doomed = true;
    } else {
      // Everything else comes in from any side of the screen, or is already on it.
      const side = Math.floor(random() * 4);
      x = anywhere ? random() * width : side === 0 ? -80 : side === 1 ? width + 80 : random() * width;
      y = anywhere ? random() * height : side === 2 ? -80 : side === 3 ? height + 80 : random() * height;
      // About one in four heads for the black hole and is swallowed; the rest just drift past.
      doomed = hole.radius > 0 && random() < 0.25;
      const targetX = doomed ? hole.x : width * (0.1 + random() * 0.8);
      const targetY = doomed ? hole.y : height * (0.1 + random() * 0.8);
      const aim = Math.atan2(targetY - y, targetX - x) + (random() - 0.5) * (doomed ? 0.3 : 0.8);
      // Doomed ones move a bit faster, so they reach the black hole in time to be seen.
      vx = Math.cos(aim) * speed * (doomed ? 2.2 : 1);
      vy = Math.sin(aim) * speed * (doomed ? 2.2 : 1);
    }
    return {
      x, y, vx, vy,
      // Radius in pixels: the biggest are about 60 pixels across.
      size: (isSmall ? 0.6 : 1) * (9 + random() * 16) * (0.5 + 0.5 * depth) * (index % 3 === 0 ? 1.3 : 1),
      angle: random() * Math.PI * 2,
      spin: (random() - 0.5) * 0.8,
      shape: Array.from({ length: 14 }, () => 0.72 + random() * 0.38),
      depth,
      craters: Array.from({ length: 2 + Math.floor(random() * 3) }, () => [
        (random() - 0.5) * 0.9, (random() - 0.5) * 0.7, 0.12 + random() * 0.18,
      ] as [number, number, number]),
      doomed,
      scale: 1,
    };
  }

  /** How visible a rock is: it fades out over the words and the form. */
  function clearOfForm(x: number, y: number) {
    const dx = Math.max(0, Math.abs(x - width / 2) - 260) / 120;
    const top = height * 0.44;
    const bottom = height * 0.9;
    const dy = y < top ? (top - y) / 80 : y > bottom ? (y - bottom) / 80 : 0;
    return Math.min(1, Math.max(dx, dy));
  }

  /** A soft cloud of dust, drawn once and reused. */
  function cloud(index: number) {
    const size = 512;
    const piece = document.createElement("canvas");
    piece.width = piece.height = size;
    const c = piece.getContext("2d")!;
    for (let i = 0; i < 14; i++) {
      const x = size / 2 + (random() - 0.5) * size * 0.55;
      const y = size / 2 + (random() - 0.5) * size * 0.35;
      const r = size * (0.08 + random() * 0.2);
      const shade = index % 2 ? "205, 210, 222" : "190, 190, 196";
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${shade}, ${0.006 + random() * 0.008})`);
      g.addColorStop(1, `rgba(${shade}, 0)`);
      c.fillStyle = g;
      c.fillRect(0, 0, size, size);
    }
    return piece;
  }

  /** Where something at (x, y) appears: light passing the hole bends outwards. */
  function lensed(x: number, y: number): [number, number, number] {
    const dx = x - hole.x;
    const dy = (y - hole.y) * 1.6;
    const r = Math.hypot(dx, dy);
    if (!hole.radius || r < 1) return [x, y, 1];
    const ring = hole.radius * 1.35;
    const push = (ring * ring) / r;
    const scale = (r + push) / r;
    // Brighter close to the ring, hidden behind the shadow.
    const near = Math.exp(-Math.pow((r + push - ring * 1.6) / (ring * 0.5), 2));
    return [hole.x + dx * scale, hole.y + (dy * scale) / 1.6, 1 + near * 1.5];
  }

  function draw(now: number) {
    const seconds = Math.min((now - last) / 1000, 0.1);
    last = now;
    const time = now / 1000;
    ctx.clearRect(0, 0, width, height);

    // Dust clouds, very slow.
    for (const c of clouds) {
      c.x += c.vx * seconds;
      if (c.x > 1.3) c.x = -0.3;
      if (c.x < -0.3) c.x = 1.3;
      const size = Math.max(width, height) * c.size * 0.8;
      ctx.drawImage(c.canvas, c.x * width - size / 2, c.y * height - size / 2, size, size);
    }

    // Stars, the nearer layers drifting faster.
    for (const star of stars) {
      star.x = (star.x + (LAYERS[star.layer].speed / 60) * seconds) % 1;
      const [x, y, boost] = lensed(star.x * width, star.y * height);
      if (Math.hypot(x - hole.x, (y - hole.y) * 1.6) < hole.radius) continue;
      let light = star.light * boost;
      if (star.twinkle >= 0) light *= 0.6 + 0.4 * Math.sin(time * 1.3 + star.twinkle);
      ctx.fillStyle = `rgba(235, 238, 245, ${Math.min(1, light)})`;
      ctx.beginPath();
      ctx.arc(x, y, star.size, 0, Math.PI * 2);
      ctx.fill();
      if (star.layer === 2 && star.size > 1.3) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, star.size * 6);
        g.addColorStop(0, `rgba(230, 235, 250, ${0.18 * light})`);
        g.addColorStop(1, "rgba(230, 235, 250, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(x - star.size * 6, y - star.size * 6, star.size * 12, star.size * 12);
      }
    }

    // Fine dust. Some is caught and spirals into the hole.
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      const dx = hole.x - m.x;
      const dy = hole.y - m.y;
      const r = Math.hypot(dx, dy) || 1;
      if (m.falling && hole.radius && r < hole.radius * 9) {
        const pull = (hole.radius * hole.radius * 40) / (r * r);
        m.vx += ((dx / r) * pull + (-dy / r) * pull * 0.9) * seconds;
        m.vy += ((dy / r) * pull + (dx / r) * pull * 0.9) * seconds * 0.6;
      }
      m.x += m.vx * seconds;
      m.y += m.vy * seconds;
      if (m.x > width + 10 || m.y < -10 || m.y > height + 10 || (m.falling && r < hole.radius * 0.9)) {
        motes[i] = newMote(false);
        continue;
      }
      const speed = Math.hypot(m.vx, m.vy);
      const fade = m.falling ? Math.min(1, r / (hole.radius * 1.5)) : 1;
      ctx.strokeStyle = `rgba(220, 224, 232, ${m.light * fade})`;
      ctx.lineWidth = m.size;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      // Fast dust leaves a short trail.
      const trail = Math.min(18, speed * 0.08);
      ctx.lineTo(m.x - (m.vx / speed) * trail - 0.01, m.y - (m.vy / speed) * trail);
      ctx.stroke();
    }

    // Asteroids, lit from the hole's glowing disk.
    for (let i = 0; i < rocks.length; i++) {
      const rock = rocks[i];
      if (rock.doomed && hole.radius) {
        // Pulled in along a tightening spiral, spinning faster as it falls.
        const dx = hole.x - rock.x;
        const dy = hole.y - rock.y;
        const r = Math.hypot(dx, dy) || 1;
        const pull = Math.min(1400, (hole.radius * hole.radius * 420) / (r * r));
        rock.vx += ((dx / r) * pull - (dy / r) * pull * 0.6) * seconds;
        rock.vy += ((dy / r) * pull + (dx / r) * pull * 0.6) * seconds;
        const drag = Math.exp(-seconds * 0.9);
        rock.vx *= drag;
        rock.vy *= drag;
        rock.spin += Math.sign(rock.spin || 1) * pull * 0.004 * seconds;
        rock.scale = Math.min(1, Math.max(0, (r - hole.radius * 0.8) / (hole.radius * 1.6)));
        if (rock.scale <= 0.02) {
          // Swallowed: the black hole's ring flashes, and the rock's crumbs
          // circle in after it.
          flare();
          const start = Math.atan2(rock.y - hole.y, rock.x - hole.x);
          swallows.push({
            x: rock.x, y: rock.y, age: 0,
            crumbs: Array.from({ length: 14 }, () => [
              start + (random() - 0.5) * 1.2, Math.hypot(rock.x - hole.x, rock.y - hole.y) * (0.9 + random() * 0.5), 0.6 + random() * 1.2,
            ]),
          });
          rocks[i] = newRock(i, false);
          continue;
        }
      } else if (hole.radius) {
        // Rocks passing by only bend their path a little and fly on.
        const dx = hole.x - rock.x;
        const dy = hole.y - rock.y;
        const r2 = Math.max(dx * dx + dy * dy, hole.radius * hole.radius * 9);
        const pull = (hole.radius * hole.radius * 25) / r2;
        const r = Math.sqrt(r2);
        rock.vx += (dx / r) * pull * seconds;
        rock.vy += (dy / r) * pull * seconds;
      }
      rock.x += rock.vx * seconds;
      rock.y += rock.vy * seconds;
      rock.angle += rock.spin * seconds;
      if (rock.x < -120 || rock.x > width + 120 || rock.y < -120 || rock.y > height + 120) {
        rocks[i] = newRock(i, false);
        continue;
      }
      drawRock(rock);
    }

    // Swallowed rocks: a quick flash where it vanished, and crumbs that
    // spiral into the black hole and fade.
    swallows = swallows.filter((w) => (w.age += seconds) < SWALLOW_SECONDS);
    for (const w of swallows) {
      const t = w.age / SWALLOW_SECONDS;
      if (t < 0.35) {
        const flash = 1 - t / 0.35;
        const size = 6 + 26 * (t / 0.35);
        const g = ctx.createRadialGradient(w.x, w.y, 0, w.x, w.y, size);
        g.addColorStop(0, `rgba(255, 255, 255, ${0.9 * flash})`);
        g.addColorStop(1, "rgba(230, 236, 250, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(w.x - size, w.y - size, size * 2, size * 2);
      }
      // A faint ripple spreading out from where it vanished.
      ctx.strokeStyle = `rgba(230, 236, 250, ${0.45 * (1 - t) ** 2})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(w.x, w.y, 4 + t * 46, 0, Math.PI * 2);
      ctx.stroke();
      for (const [angle, distance, size] of w.crumbs) {
        const a = angle + t * 4.5;
        const d = distance * (1 - t) ** 1.6;
        ctx.fillStyle = `rgba(240, 242, 250, ${0.85 * (1 - t)})`;
        ctx.beginPath();
        ctx.arc(hole.x + Math.cos(a) * d, hole.y + Math.sin(a) * d * 0.55, size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Now and then a shooting star.
    nextStreak -= seconds;
    if (nextStreak <= 0) {
      nextStreak = 2 + random() * 2;
      // Sometimes two at once.
      const count = random() < 0.25 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const angle = (0.12 + random() * 0.6) * Math.PI * (random() < 0.5 ? 1 : -1) + Math.PI / 2;
        // About one in four is a dying star: slower, so it can be followed.
        const dying = random() < 0.25;
        const speed = (dying ? 420 : 800) + random() * 700 * (dying ? 0.5 : 1);
        const streak = {
          x: random() * width,
          y: random() * height * 0.55,
          vx: Math.sin(angle) * speed,
          vy: Math.abs(Math.cos(angle)) * speed * 0.6,
          age: -i * 0.25,
          life: 0.8 + random() * 0.7,
          length: 140 + random() * 220,
          dying,
        };
        // A dying star must never end over the words or the form.
        while (dying && streak.life > 0.4 && clearOfForm(
          streak.x + streak.vx * streak.life, streak.y + streak.vy * streak.life) < 1) {
          streak.life -= 0.1;
        }
        streaks.push(streak);
      }
    }
    streaks = streaks.filter((s) => {
      s.age += seconds;
      if (s.age < s.life) return true;
      if (s.dying) {
        collapses.push({
          x: s.x, y: s.y, age: 0,
          sparks: Array.from({ length: 7 }, () => [random() * Math.PI * 2, 10 + random() * 24]),
        });
      }
      return false;
    });
    for (const s of streaks) {
      if (s.age < 0) continue;
      s.x += s.vx * seconds;
      s.y += s.vy * seconds;
      const progress = s.age / s.life;
      // A dying star stays bright to the end and flares just before it collapses.
      const fade = s.dying ? Math.min(1, progress * 6) : Math.sin(progress * Math.PI);
      if (s.dying) drawDyingHead(s.x, s.y, 1 + 1.6 * Math.max(0, (progress - 0.7) / 0.3) ** 2, fade);
      const speed = Math.hypot(s.vx, s.vy);
      const tx = s.x - (s.vx / speed) * s.length;
      const ty = s.y - (s.vy / speed) * s.length;
      const g = ctx.createLinearGradient(s.x, s.y, tx, ty);
      g.addColorStop(0, `rgba(255, 255, 255, ${fade})`);
      g.addColorStop(0.25, `rgba(225, 232, 245, ${0.45 * fade})`);
      g.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      // A small glowing head.
      const head = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, 7);
      head.addColorStop(0, `rgba(255, 255, 255, ${0.8 * fade})`);
      head.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = head;
      ctx.fillRect(s.x - 7, s.y - 7, 14, 14);
    }

    // Dying stars: a flash, then the glow shrinks to a point, a faint ring
    // ripples out, and a few sparks drift and fade.
    collapses = collapses.filter((c) => (c.age += seconds) < COLLAPSE_SECONDS);
    for (const c of collapses) {
      const t = c.age / COLLAPSE_SECONDS;
      if (t < 0.12) drawDyingHead(c.x, c.y, 2.6 + 4 * t, 1);
      else if (t < 0.45) drawDyingHead(c.x, c.y, Math.max(0.15, 3 * (1 - (t - 0.12) / 0.33) ** 2), 1);
      else {
        const point = 1 - (t - 0.45) / 0.55;
        ctx.fillStyle = `rgba(255, 255, 255, ${point})`;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      if (t > 0.12) {
        const ring = (t - 0.12) / 0.88;
        ctx.strokeStyle = `rgba(230, 235, 245, ${0.5 * (1 - ring) ** 2})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 6 + ring * 60, 0, Math.PI * 2);
        ctx.stroke();
        for (const [angle, reach] of c.sparks) {
          const d = reach * Math.sqrt(ring);
          ctx.fillStyle = `rgba(240, 242, 250, ${0.7 * (1 - ring)})`;
          ctx.fillRect(c.x + Math.cos(angle) * d - 0.75, c.y + Math.sin(angle) * d - 0.75, 1.5, 1.5);
        }
      }
    }
  }

  /** The bright head of a dying star: a glow, a halo and a small cross of light. */
  function drawDyingHead(x: number, y: number, scale: number, light: number) {
    const halo = 22 * scale;
    const g = ctx.createRadialGradient(x, y, 0, x, y, halo);
    g.addColorStop(0, `rgba(255, 255, 255, ${light})`);
    g.addColorStop(0.15, `rgba(240, 244, 255, ${0.75 * light})`);
    g.addColorStop(0.45, `rgba(220, 228, 245, ${0.18 * light})`);
    g.addColorStop(1, "rgba(220, 228, 245, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - halo, y - halo, halo * 2, halo * 2);
    const glint = 16 * scale;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.55 * light})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - glint, y);
    ctx.lineTo(x + glint, y);
    ctx.moveTo(x, y - glint);
    ctx.lineTo(x, y + glint);
    ctx.stroke();
  }

  function drawRock(rock: Rock) {
    const seen = clearOfForm(rock.x, rock.y);
    if (seen <= 0) return;
    const toLight = Math.atan2(hole.y - rock.y, hole.x - rock.x) - rock.angle;
    const lx = Math.cos(toLight);
    const ly = Math.sin(toLight);
    const r = rock.size * rock.scale;
    if (r < 0.5) return;
    ctx.save();
    ctx.translate(rock.x, rock.y);
    if (rock.doomed && rock.scale < 1) {
      // Falling in: it glows from the disk's light and stretches along its path.
      const falling = 1 - rock.scale;
      const glow = r * (2.5 + 2 * falling);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, glow);
      g.addColorStop(0, `rgba(235, 240, 255, ${0.35 * falling * seen})`);
      g.addColorStop(1, "rgba(235, 240, 255, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(-glow, -glow, glow * 2, glow * 2);
      const along = Math.atan2(rock.vy, rock.vx);
      ctx.rotate(along);
      ctx.scale(1 + falling * 1.4, 1 - falling * 0.45);
      ctx.rotate(-along);
    }
    ctx.rotate(rock.angle);
    ctx.globalAlpha = seen * (0.6 + 0.4 * rock.depth);
    ctx.beginPath();
    rock.shape.forEach((reach, index) => {
      const a = (index / rock.shape.length) * Math.PI * 2;
      const x = Math.cos(a) * r * reach;
      const y = Math.sin(a) * r * reach * 0.82;
      if (index) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    });
    ctx.closePath();
    // Lit on the side facing the black hole's glow, dark on the far side.
    const body = ctx.createRadialGradient(lx * r * 0.45, ly * r * 0.45, r * 0.05, 0, 0, r * 1.15);
    const lit = Math.round(120 + 70 * rock.depth);
    body.addColorStop(0, `rgb(${lit}, ${lit}, ${lit + 6})`);
    body.addColorStop(0.5, "rgb(52, 52, 58)");
    body.addColorStop(1, "rgb(10, 10, 12)");
    ctx.fillStyle = body;
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (const [cx, cy, size] of rock.craters) {
      const x = cx * r;
      const y = cy * r;
      const cr = size * r;
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.beginPath();
      ctx.arc(x, y, cr, 0, Math.PI * 2);
      ctx.fill();
      // The crater's far rim catches the light.
      ctx.strokeStyle = "rgba(220, 222, 230, 0.22)";
      ctx.lineWidth = Math.max(0.6, cr * 0.25);
      ctx.beginPath();
      ctx.arc(x, y, cr, toLight + Math.PI - 1.1, toLight + Math.PI + 1.1);
      ctx.stroke();
    }
    ctx.restore();
    // A bright rim along the lit edge.
    ctx.beginPath();
    rock.shape.forEach((reach, index) => {
      const a = (index / rock.shape.length) * Math.PI * 2;
      const x = Math.cos(a) * r * reach;
      const y = Math.sin(a) * r * reach * 0.82;
      if (index) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    });
    ctx.closePath();
    const rim = ctx.createLinearGradient(lx * r, ly * r, -lx * r, -ly * r);
    rim.addColorStop(0, "rgba(240, 242, 248, 0.7)");
    rim.addColorStop(0.45, "rgba(240, 242, 248, 0)");
    ctx.strokeStyle = rim;
    ctx.lineWidth = Math.max(0.8, r * 0.07);
    ctx.stroke();
    ctx.restore();
  }

  function loop(now: number) {
    draw(now);
    frame = requestAnimationFrame(loop);
  }

  function onVisibility() {
    cancelAnimationFrame(frame);
    if (!document.hidden && !isStill) {
      last = performance.now();
      frame = requestAnimationFrame(loop);
    }
  }

  resize();
  // The black hole's place can settle after fonts and pictures load.
  const settle = setInterval(findHole, 500);
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", onVisibility);
  if (isStill) draw(performance.now());
  else frame = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(frame);
    clearInterval(settle);
    window.removeEventListener("resize", resize);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}

function between([low, high]: readonly [number, number], t: number) {
  return low + (high - low) * t;
}

/** Numbers that look random but are the same on every visit. */
function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}
