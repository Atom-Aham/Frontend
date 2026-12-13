"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import picture from "../../../public/eclipse.webp";

/**
 * The eclipse's colours, from the rim outwards (red, green, blue, 0 to 1).
 * For silver-grey instead, try rim [1, 1, 1], glow [0.6, 0.62, 0.66],
 * deep [0.06, 0.06, 0.07].
 */
const COLOURS = {
  rim: [1, 0.97, 0.92],
  glow: [0.16, 0.5, 0.78],
  deep: [0.02, 0.09, 0.18],
} as const;

/** The opening flash plays once per visit (per browser tab). */
const INTRO_KEY = "atom-eclipse-intro";
const INTRO_SECONDS = 2.6;

/**
 * A total eclipse, drawn live by the graphics card so it stays sharp on any
 * screen: a dark moon, a bright rim, and the sun's glow (the corona) streaming
 * out in fine rays that slowly drift and shimmer.
 *
 * It fills its container. `x`, `y` place the moon's centre (0 to 1 across the
 * container) and `size` is the moon's width as a share of the shorter side.
 * If the device can't draw it, a still photo shows instead. If the user asked
 * their device for less motion, it draws one frame and stops.
 *
 * Opening: the "diamond ring". A bead of sunlight shines at the moon's edge,
 * then the corona blooms out around it and settles. `onIntroDone` runs as the
 * bloom settles (at once when there is no opening).
 */
export function Eclipse({
  className,
  x,
  y,
  size,
  onIntroDone,
}: {
  className?: string;
  x: number;
  y: number;
  size: number;
  onIntroDone?: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"starting" | "live" | "still">("starting");
  const place = useRef({ x, y, size });
  const introDone = useRef(onIntroDone);
  useEffect(() => {
    place.current = { x, y, size };
    introDone.current = onIntroDone;
  });

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const stop = draw(element, place, () => setState("live"), () => introDone.current?.());
    if (!stop) {
      introDone.current?.();
      setState("still");
      return;
    }
    return stop;
  }, []);

  return (
    <div aria-hidden="true" className={cn("pointer-events-none overflow-hidden bg-black [container-type:size]", className)}>
      {state === "still" && (
        <Image
          src={picture}
          alt=""
          priority
          sizes="100vw"
          className="absolute h-auto max-w-none -translate-x-1/2 -translate-y-1/2"
          style={{
            left: `${x * 100}%`,
            top: `${y * 100}%`,
            // The photo's moon is 1/3.9 of its width.
            width: `calc(${size * 3.9} * min(100cqw, 100cqh))`,
          }}
        />
      )}
      <canvas
        ref={canvas}
        className={cn(
          "absolute inset-0 size-full transition-opacity duration-500",
          state === "live" ? "opacity-100" : "opacity-0",
        )}
      />
    </div>
  );
}

const vertexShader = `
attribute vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }`;

/*
 * Everything is measured in moon radii from the moon's centre.
 * The corona is bright right at the rim and fades fast further out. Its
 * brightness changes around the circle in long streamers (slow noise) and fine
 * rays (fast noise along the angle only). The noise moves outwards over time,
 * so the light seems to flow from the sun.
 */
const fragmentShader = `
precision highp float;
uniform vec2 size;
uniform vec2 centre;
uniform float radius;
uniform float time;
uniform float intro;
uniform vec3 rimColour;
uniform vec3 glowColour;
uniform vec3 deepColour;

float hash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float noise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x),
        mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x),
        mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}

float fbm(vec3 p) {
  float sum = 0.0;
  float amount = 0.5;
  for (int i = 0; i < 5; i++) {
    sum += amount * noise(p);
    p *= 2.03;
    amount *= 0.5;
  }
  return sum;
}

void main() {
  vec2 pixel = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 d = (pixel - centre) / radius;
  float r = length(d);
  // A very slow turn.
  float angle = atan(d.y, d.x) + time * 0.006;
  vec2 around = vec2(cos(angle), sin(angle));
  float out_ = log(max(r, 1.0));

  // Long streamers, widest along the sides like the real thing.
  float wings = 0.3 + 0.7 * pow(abs(cos(angle + 0.12)), 2.2);
  float streamers = fbm(vec3(around * 2.2, out_ * 1.6 - time * 0.035));
  // Fine rays: lots of change around the circle, very little outwards.
  float rays = fbm(vec3(around * 26.0, out_ * 0.9 - time * 0.06));
  float rays2 = noise(vec3(around * 70.0, out_ * 0.6 - time * 0.09));

  float reach = 0.16 + 0.95 * wings * smoothstep(0.3, 0.8, streamers);
  float rayMix = 0.25 + 1.3 * rays * rays + 0.35 * rays2;
  float corona = exp(-(r - 1.0) / reach) * rayMix
    + exp(-(r - 1.0) * 3.5) * 0.45 * (0.6 + 0.8 * rays);
  float rim = exp(-(r - 1.0) * 26.0) * 1.6 + exp(-(r - 1.0) * 7.0) * 0.9;
  float halo = exp(-(r - 1.0) * 0.8) * 0.06 * (0.4 + wings) * (0.5 + streamers);
  float pulse = 1.0 + 0.05 * sin(time * 0.7);
  // The opening: the corona grows outwards from the rim.
  float bloom = smoothstep(0.18, 1.0, intro);
  float grown = smoothstep(bloom * 3.2 - 0.25, bloom * 3.2 + 0.35, r - 1.0);
  float light = (corona * 0.9 * (1.0 - grown) * bloom + rim * mix(0.35, 1.0, bloom) + halo * bloom) * pulse;

  // The diamond ring: a bead of sun at the upper right, brightest at the start.
  float beadAngle = -0.75;
  vec2 bead = vec2(cos(beadAngle), sin(beadAngle)) * 1.0;
  float bead_ = (1.0 - smoothstep(0.08, 0.55, intro)) * smoothstep(0.0, 0.06, intro);
  float dist = length(d - bead);
  light += bead_ * (exp(-dist * 9.0) * 6.0 + exp(-dist * 2.2) * 0.9
    + exp(-abs(d.y - bead.y) * 60.0) * exp(-abs(d.x - bead.x) * 1.6) * 0.5 * smoothstep(1.0, 1.02, r));

  // White near the sun, blue as it thins out.
  vec3 warm = rimColour;
  vec3 blue = glowColour;
  vec3 deep = deepColour;
  vec3 tint = mix(blue, warm, smoothstep(0.35, 1.6, light));
  tint = mix(deep, tint, smoothstep(0.0, 0.25, light));
  vec3 colour = 1.0 - exp(-tint * light * 1.6);

  // The moon, with a crisp edge that is still smooth.
  float edge = 1.5 / radius;
  colour *= smoothstep(1.0 - edge, 1.0 + edge, r);

  // A little grain hides colour banding.
  colour += (hash(vec3(gl_FragCoord.xy, time)) - 0.5) / 255.0 * 2.0;
  gl_FragColor = vec4(colour, 1.0);
}`;

type Place = { current: { x: number; y: number; size: number } };

/** Starts drawing. Returns how to stop, or null if this device can't draw it. */
function draw(
  canvas: HTMLCanvasElement,
  place: Place,
  onFirstFrame: () => void,
  onIntroDone: () => void,
) {
  const gl = canvas.getContext("webgl", { antialias: false, depth: false, alpha: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertexShader],
    [gl.FRAGMENT_SHADER, fragmentShader],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  const size = gl.getUniformLocation(program, "size");
  const centre = gl.getUniformLocation(program, "centre");
  const radius = gl.getUniformLocation(program, "radius");
  const time = gl.getUniformLocation(program, "time");
  const intro = gl.getUniformLocation(program, "intro");
  gl.uniform3fv(gl.getUniformLocation(program, "rimColour"), COLOURS.rim);
  gl.uniform3fv(gl.getUniformLocation(program, "glowColour"), COLOURS.glow);
  gl.uniform3fv(gl.getUniformLocation(program, "deepColour"), COLOURS.deep);

  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Sharp on high-density screens, without drawing more pixels than needed.
  const density = Math.min(window.devicePixelRatio || 1, 2);
  const start = performance.now() - 40_000;
  const playIntro = !still && !sessionStorage.getItem(INTRO_KEY);
  sessionStorage.setItem(INTRO_KEY, "1");
  let introStart = 0;
  let isIntroDone = !playIntro;
  if (isIntroDone) onIntroDone();
  let frame = 0;
  let isFirst = true;

  function render(now: number) {
    frame = 0;
    const width = Math.round(canvas.clientWidth * density);
    const height = Math.round(canvas.clientHeight * density);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl!.viewport(0, 0, width, height);
    }
    const { x, y, size: share } = place.current;
    gl!.uniform2f(size, width, height);
    gl!.uniform2f(centre, x * width, y * height);
    gl!.uniform1f(radius, (share * Math.min(width, height)) / 2);
    gl!.uniform1f(time, (now - start) / 1000);
    if (!introStart) introStart = now;
    const progress = playIntro ? Math.min(1, (now - introStart) / 1000 / INTRO_SECONDS) : 1;
    gl!.uniform1f(intro, progress);
    if (!isIntroDone && progress > 0.72) {
      isIntroDone = true;
      onIntroDone();
    }
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    if (isFirst) {
      isFirst = false;
      onFirstFrame();
    }
    if (!still) schedule();
  }

  function schedule() {
    if (frame || document.hidden) return;
    frame = requestAnimationFrame(render);
  }

  const redraw = () => (still ? render(performance.now()) : schedule());
  const resize = new ResizeObserver(redraw);
  resize.observe(canvas);
  document.addEventListener("visibilitychange", redraw);
  redraw();

  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    document.removeEventListener("visibilitychange", redraw);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
}
