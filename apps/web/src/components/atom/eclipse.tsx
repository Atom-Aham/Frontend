"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import photo from "../../../public/eclipse.webp";

/**
 * The colours of the sharp rays drawn over the photo (red, green, blue, 0 to 1),
 * from the rim outwards. For silver-grey, try glow [0.62, 0.64, 0.68] and set
 * `PHOTO_COLOUR` to 0.
 */
const COLOURS = {
  rim: [1, 0.97, 0.92],
  glow: [0.35, 0.68, 0.92],
} as const;
/** 1 keeps the photo's own blue; 0 turns it grey. */
const PHOTO_COLOUR = 1;

/** Where the moon is in the photo: centre and radius, as shares of the photo's width. */
const PHOTO_MOON = { x: 0.5, y: 0.5 * (photo.height / photo.width), radius: 265 / photo.width };

/** The opening flash plays once per visit (per browser tab). */
const INTRO_KEY = "atom-eclipse-intro";
const INTRO_SECONDS = 2.6;

export type MoonPlace = { x: number; y: number; radius: number };

/**
 * A total eclipse that moves: Tej's photo, drawn by the graphics card. Its
 * blue waves stream slowly out from the moon and sway, sharp rays shimmer on
 * top, and the moon is redrawn as a crisp circle. It fills its container;
 * `moon` places the moon, in CSS pixels from the container's top left.
 *
 * It opens with the "diamond ring": a bead of sunlight at the moon's edge, then
 * the glow blooms out. `onIntroDone` runs as it settles (at once when there is
 * no opening). If the device can't draw it, the still photo shows. If the user
 * asked for less motion, it drifts very slowly and skips the opening.
 */
export function Eclipse({
  className,
  moon,
  onIntroDone,
}: {
  className?: string;
  moon: MoonPlace | null;
  onIntroDone?: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const place = useRef(moon);
  const introDone = useRef(onIntroDone);
  const [isStill, setIsStill] = useState(false);

  useEffect(() => {
    place.current = moon;
    introDone.current = onIntroDone;
  });

  useEffect(() => {
    const container = box.current;
    if (!container) return;
    // A fresh canvas each time: React may start this twice while developing,
    // and a canvas whose drawing was shut down can't draw again.
    const canvas = document.createElement("canvas");
    canvas.className = "absolute inset-0 size-full opacity-0 transition-opacity duration-500";
    container.append(canvas);
    const stop = draw(canvas, place, () => introDone.current?.());
    if (!stop) {
      canvas.remove();
      introDone.current?.();
      setIsStill(true);
      return;
    }
    return () => {
      stop();
      canvas.remove();
    };
  }, []);

  const photoWidth = moon ? moon.radius / PHOTO_MOON.radius : 0;
  return (
    <div ref={box} aria-hidden="true" className={cn("pointer-events-none overflow-hidden bg-black", className)}>
      {isStill && moon && (
        <Image
          src={photo}
          alt=""
          priority
          sizes="100vw"
          className="absolute h-auto max-w-none"
          style={{
            width: photoWidth,
            left: moon.x - photoWidth * PHOTO_MOON.x,
            top: moon.y - photoWidth * PHOTO_MOON.y,
          }}
        />
      )}
    </div>
  );
}

const vertexShader = `
attribute vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }`;

/*
 * Distances are in moon radii from the moon's centre.
 *
 * The photo moves by "flow": it is read a little closer to the moon than where
 * it is drawn, by an amount that grows over each cycle, so its light seems to
 * stream outwards. Two copies half a cycle apart fade into each other, so the
 * loop never jumps. A gentle sway turns the wisps back and forth.
 *
 * Sharp rays (thin bright lines made from noise around the circle) are added on
 * top, so the waves have crisp detail and not only the photo's softness.
 */
const fragmentShader = `
precision highp float;
uniform sampler2D photo;
uniform vec3 photoMoon;
uniform float photoAspect;
uniform vec2 size;
uniform vec2 centre;
uniform float radius;
uniform float time;
uniform float intro;
uniform float photoColour;
uniform vec3 rimColour;
uniform vec3 glowColour;

const float TAU = 6.2831853;
const float CYCLE = 8.0;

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

// Thin bright lines where the noise crosses its middle.
float ridges(vec3 p) {
  float n = 1.0 - abs(2.0 * noise(p) - 1.0);
  return n * n * n * n;
}

// The photo, read at a distance (in moon radii) and angle from the moon's centre.
vec3 photoAt(float r, float angle) {
  vec2 at = photoMoon.xy + vec2(cos(angle), sin(angle)) * r * photoMoon.z;
  vec2 uv = vec2(at.x, at.y / photoAspect);
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec3(0.0);
  return texture2D(photo, uv).rgb;
}

// The photo, flowing outwards. 'phase' runs 0 to 1 over a cycle.
vec3 flowing(float r, float angle, float phase) {
  float pull = phase * 0.24 * smoothstep(1.02, 1.6, r);
  float sway = 0.08 * sin(time * TAU / 9.0 + r * 1.7) * smoothstep(1.05, 2.0, r);
  return photoAt(1.0 + (r - 1.0) * (1.0 - pull), angle + sway);
}

void main() {
  vec2 pixel = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 d = (pixel - centre) / radius;
  float r = length(d);
  float angle = atan(d.y, d.x);
  vec2 around = vec2(cos(angle), sin(angle));
  float out_ = log(max(r, 1.0));

  // The photo, as two flowing copies that take turns.
  float a = fract(time / CYCLE);
  float b = fract(time / CYCLE + 0.5);
  vec3 colour = mix(flowing(r, angle, a), flowing(r, angle, b), abs(2.0 * a - 1.0));
  float grey = dot(colour, vec3(0.3, 0.55, 0.15));
  colour = mix(vec3(grey), colour, photoColour);

  // Sharp rays: many thin ones, streaming out and shimmering.
  float fine = ridges(vec3(around * 38.0, out_ * 1.4 - time * 0.07));
  float finer = ridges(vec3(around * 90.0, out_ * 1.1 - time * 0.11));
  float reach = exp(-(r - 1.0) / 0.32);
  vec3 rays = mix(glowColour, rimColour, exp(-(r - 1.0) * 5.0))
    * (fine * 0.55 + finer * 0.35) * reach * smoothstep(1.0, 1.015, r);
  // Rays show most where the photo is already bright, so they follow its shape.
  colour += rays * (0.2 + 0.9 * grey);

  // A gentle breath.
  colour *= 1.0 + 0.05 * sin(time * TAU / 7.0);

  // The opening: everything grows out from the rim.
  float bloom = smoothstep(0.18, 1.0, intro);
  colour *= mix(smoothstep(0.35, 0.0, r - 1.0) * 0.4, 1.0, bloom)
    * (1.0 - smoothstep(bloom * 3.0 - 0.2, bloom * 3.0 + 0.4, r - 1.0));
  // The diamond ring: a bead of sun at the upper right, brightest at the start.
  vec2 bead = vec2(cos(-0.75), sin(-0.75));
  float flash = (1.0 - smoothstep(0.08, 0.55, intro)) * smoothstep(0.0, 0.06, intro);
  float dist = length(d - bead);
  colour += flash * rimColour * (exp(-dist * 9.0) * 2.5 + exp(-dist * 2.4) * 0.45
    + exp(-abs(d.y - bead.y) * 70.0) * exp(-abs(d.x - bead.x) * 1.4) * 0.4);

  // The moon: a crisp circle, smooth at the edge.
  float edge = 1.2 / radius;
  colour *= smoothstep(1.0 - edge, 1.0 + edge, r);

  // A little grain hides colour banding.
  colour += (hash(vec3(gl_FragCoord.xy, fract(time))) - 0.5) / 128.0;
  gl_FragColor = vec4(colour, 1.0);
}`;

type Place = { current: MoonPlace | null };

/** Starts drawing. Returns how to stop, or null if this device can't draw it. */
function draw(canvas: HTMLCanvasElement, place: Place, onIntroDone: () => void) {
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

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const size = uniform("size");
  const centre = uniform("centre");
  const radius = uniform("radius");
  const time = uniform("time");
  const intro = uniform("intro");
  gl.uniform3fv(uniform("rimColour"), COLOURS.rim);
  gl.uniform3fv(uniform("glowColour"), COLOURS.glow);
  gl.uniform1f(uniform("photoColour"), PHOTO_COLOUR);
  gl.uniform3f(uniform("photoMoon"), PHOTO_MOON.x, PHOTO_MOON.y, PHOTO_MOON.radius);
  gl.uniform1f(uniform("photoAspect"), photo.height / photo.width);

  const slow = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Sharp on high-density screens, without drawing more pixels than needed.
  const density = Math.min(window.devicePixelRatio || 1, 2);
  const start = performance.now() - 30_000;
  const playIntro = !slow && !sessionStorage.getItem(INTRO_KEY);
  sessionStorage.setItem(INTRO_KEY, "1");
  let introStart = 0;
  let isIntroDone = false;
  let hasPhoto = false;
  let frame = 0;
  let isStopped = false;

  function render(now: number) {
    frame = 0;
    const moon = place.current;
    if (moon) {
      const width = Math.round(canvas.clientWidth * density);
      const height = Math.round(canvas.clientHeight * density);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl!.viewport(0, 0, width, height);
      }
      if (!introStart) {
        introStart = now;
        canvas.style.opacity = "1";
      }
      const progress = playIntro ? Math.min(1, (now - introStart) / 1000 / INTRO_SECONDS) : 1;
      gl!.uniform2f(size, width, height);
      gl!.uniform2f(centre, moon.x * density, moon.y * density);
      gl!.uniform1f(radius, moon.radius * density);
      // Less motion: the same picture, moving at a fifth of the speed.
      gl!.uniform1f(time, ((now - start) / 1000) * (slow ? 0.2 : 1));
      gl!.uniform1f(intro, progress);
      gl!.drawArrays(gl!.TRIANGLES, 0, 3);
      if (!isIntroDone && progress > 0.72) {
        isIntroDone = true;
        onIntroDone();
      }
    }
    schedule();
  }

  function schedule() {
    if (frame || isStopped || !hasPhoto || document.hidden) return;
    frame = requestAnimationFrame(render);
  }

  // The photo has to load before the first frame.
  const picture = new window.Image();
  picture.src = photo.src;
  picture.decode().then(
    () => {
      if (isStopped) return;
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture);
      hasPhoto = true;
      schedule();
    },
    () => onIntroDone(),
  );

  document.addEventListener("visibilitychange", schedule);

  return () => {
    isStopped = true;
    cancelAnimationFrame(frame);
    document.removeEventListener("visibilitychange", schedule);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
}
