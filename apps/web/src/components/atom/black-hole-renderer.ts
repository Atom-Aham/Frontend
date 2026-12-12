import { readSpace } from "@/lib/space";

/**
 * Draws a moving black hole with the graphics card (WebGL 2).
 *
 * Step 1 runs once: it follows a light ray for every pixel and notes where the
 * ray meets the glowing disk. Gravity bends the rays, which is why the disk also
 * appears above and below the dark centre.
 * Step 2 runs for every frame: it only looks up those points and moves the
 * disk's pattern along, so it is cheap. When ATOM is busy the disk turns faster
 * and shines brighter.
 *
 * Distances are in units of the black hole's radius.
 */

const WIDTH = 1088;
const HEIGHT = 612;
const FRAME_MS = 1000 / 30;
const LOOP_SECONDS = 1400;

const vertexShader = `#version 300 es
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

const raysShader = `#version 300 es
precision highp float;
layout(location = 0) out vec4 firstHits;
layout(location = 1) out vec4 lastHit;

const vec2 SIZE = vec2(${WIDTH}.0, ${HEIGHT}.0);
const vec3 CAMERA = vec3(0.0, 2.7, -22.0);
const float ZOOM = 1.12;
const float TILT = -0.16;

void main() {
  vec2 s = (gl_FragCoord.xy - SIZE * 0.5) / SIZE.x;
  vec2 view = ZOOM * vec2(s.x * cos(TILT) - s.y * sin(TILT), s.x * sin(TILT) + s.y * cos(TILT));
  vec3 forward = normalize(-CAMERA);
  vec3 up = vec3(0.0, forward.z, -forward.y);
  vec3 position = CAMERA;
  vec3 direction = normalize(forward + up * view.y + vec3(view.x, 0.0, 0.0));
  vec3 spin = cross(position, direction);
  float spinSquared = dot(spin, spin);
  // How far from the centre the ray is aimed. Rays close to 2.6 circle the hole
  // and make a ring thinner than a pixel, so step 2 draws that ring instead.
  float aim = sqrt(spinSquared);
  bool onRing = aim > 2.5 && aim < 2.75;

  vec2 hits[3] = vec2[3](vec2(0.0), vec2(0.0), vec2(0.0));
  int count = 0;
  float captured = 0.0;
  for (int i = 0; i < 900; i++) {
    float r = length(position);
    if (r < 1.0) { captured = 1.0; break; }
    if (r > 40.0 || (r > 24.0 && dot(position, direction) > 0.0)) break;

    float stepSize = clamp((r - 0.9) * 0.06, 0.015, 0.5);
    direction += position * (-1.5 * spinSquared / pow(r, 5.0)) * stepSize;
    vec3 next = position + direction * stepSize;
    bool leaving = dot(position, direction) > 0.0;
    if (position.y * next.y < 0.0 && count < 3 && !(onRing && leaving)) {
      vec3 hit = mix(position, next, position.y / (position.y - next.y));
      float radius = length(hit.xz);
      if (radius > 2.5 && radius < 9.5) hits[count++] = hit.xz;
    }
    position = next;
  }
  firstHits = vec4(hits[0], hits[1]);
  lastHit = vec4(hits[2], captured, aim);
}`;

const diskShader = `#version 300 es
precision highp float;
uniform highp sampler2D firstHits;
uniform highp sampler2D lastHit;
uniform float time;
uniform float glow;
out vec4 color;

const vec2 SIZE = vec2(${WIDTH}.0, ${HEIGHT}.0);
const float INNER = 2.5;
const float OUTER = 9.5;
const float TAU = 6.2831853;
/** Seconds before the pattern is renewed. Without this it would wind up tight. */
const float CYCLE = 5.0;
/** The clock restarts after this many seconds. Everything must line up again by then. */
const float LOOP = ${LOOP_SECONDS}.0;
const int CLUMPS = 6;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

// Smooth noise that repeats around the disk, so there is no seam.
float noise(float radius, float turn, float repeats) {
  vec2 cell = floor(vec2(radius, turn));
  vec2 f = fract(vec2(radius, turn));
  f = f * f * (3.0 - 2.0 * f);
  float y0 = mod(cell.y, repeats);
  float y1 = mod(cell.y + 1.0, repeats);
  return mix(
    mix(hash(vec2(cell.x, y0)), hash(vec2(cell.x, y1)), f.y),
    mix(hash(vec2(cell.x + 1.0, y0)), hash(vec2(cell.x + 1.0, y1)), f.y),
    f.x);
}

float streaks(float radius, float turns) {
  float fine = 0.5 * noise(radius * 2.6, turns * 13.0, 13.0)
    + 0.3 * noise(radius * 7.0, turns * 22.0, 22.0)
    + 0.2 * noise(radius * 22.0, turns * 30.0, 30.0);
  float clumps = noise(radius * 1.4 + 50.0, turns * 5.0, 5.0);
  return fine * (0.55 + 0.9 * clumps);
}

// Turns per second. The inner disk orbits faster.
float orbitSpeed(float radius) {
  return 0.2 * pow(INNER / radius, 1.5);
}

// Bright clumps of gas with a tail behind them. They make the spin easy to see.
float clumps(float radius, float turns) {
  float sum = 0.0;
  for (int i = 0; i < CLUMPS; i++) {
    float n = float(i);
    float home = 3.0 + 0.75 * n;
    float speed = floor(orbitSpeed(home) * LOOP + 0.5) / LOOP;
    float ahead = fract(turns - n * 0.381966 - speed * time + 0.5) - 0.5;
    float tail = ahead > 0.0 ? 0.025 : 0.1;
    float across = (radius - home) / (0.5 + 0.06 * n);
    sum += exp(-pow(ahead / tail, 2.0) - across * across);
  }
  return sum;
}

void addDisk(vec2 hit, inout vec3 light, inout float through) {
  float radius = length(hit);
  if (radius < INNER) return;
  float along = (radius - INNER) / (OUTER - INNER);
  float angle = atan(hit.y, hit.x) / TAU;
  float turns = angle + 0.8 / sqrt(radius);

  // Two copies of the pattern fade in and out in turn.
  float speed = orbitSpeed(radius);
  float a = fract(time / CYCLE);
  float b = fract(time / CYCLE + 0.5);
  float pattern = mix(
    streaks(radius, turns - speed * (b - 0.5) * CYCLE + 0.37),
    streaks(radius, turns - speed * (a - 0.5) * CYCLE),
    1.0 - abs(2.0 * a - 1.0));

  float edge = min(1.0, along * 14.0) * pow(1.0 - along, 1.6);
  float density = edge * (0.08 + 1.3 * pow(pattern, 1.8)) * (0.5 + 3.6 * clumps(radius, angle));

  // The side moving towards the camera looks brighter.
  float towards = -hit.x / radius * sqrt(0.5 / (radius - 1.0));
  float beaming = pow(1.0 / (1.0 - towards * 0.62), 3.0);
  float heat = pow(INNER / radius, 1.5) * beaming;
  float warmth = min(1.0, heat * 0.75);
  light += through * density * heat * 2.1
    * vec3(1.25, 0.4 + 0.42 * warmth, 0.1 + 0.5 * pow(warmth, 1.6));
  through *= 1.0 - min(0.92, density * 1.5);
}

void main() {
  ivec2 pixel = ivec2(gl_FragCoord.xy);
  vec4 first = texelFetch(firstHits, pixel, 0);
  vec4 last = texelFetch(lastHit, pixel, 0);
  vec3 light = vec3(0.0);
  float through = 1.0;
  addDisk(first.xy, light, through);
  addDisk(first.zw, light, through);
  addDisk(last.xy, light, through);

  float ring = exp(-pow((last.w - 2.63) / 0.03, 2.0));
  float side = 1.0 - 0.9 * (gl_FragCoord.x / SIZE.x - 0.5) * 4.0;
  light += through * ring * side * vec3(0.75, 0.5, 0.27);

  // A slow pulse, like breathing.
  light *= glow + 0.14 * sin(time * TAU / 5.0);

  vec3 rgb = pow(1.0 - exp(-light * 1.5), vec3(1.0 / 1.5));
  float alpha = max(max(last.z, 1.0 - through), max(rgb.r, max(rgb.g, rgb.b)));
  // Fade out before the picture's edges, so it never ends in a hard line.
  vec2 edge = min(gl_FragCoord.xy, SIZE - gl_FragCoord.xy) / SIZE;
  float fade = min(1.0, min(edge.x * 9.0, edge.y * 7.0));
  color = vec4(rgb, alpha) * fade;
}`;

/** Starts drawing. Returns how to stop, or null if this device can't do it. */
export function startBlackHole(canvas: HTMLCanvasElement, onLost: () => void): (() => void) | null {
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const gl = canvas.getContext("webgl2", { antialias: false, depth: false });
  if (!gl) return null;
  const release = () => gl.getExtension("WEBGL_lose_context")?.loseContext();

  const rays = gl.getExtension("EXT_color_buffer_float") && createProgram(gl, raysShader);
  const disk = rays && createProgram(gl, diskShader);
  if (!rays || !disk) {
    release();
    return null;
  }

  // Step 1: where does each light ray meet the disk?
  gl.viewport(0, 0, WIDTH, HEIGHT);
  gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer());
  for (const unit of [0, 1]) {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, WIDTH, HEIGHT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const attachment = gl.COLOR_ATTACHMENT0 + unit;
    gl.framebufferTexture2D(gl.FRAMEBUFFER, attachment, gl.TEXTURE_2D, texture, 0);
  }
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  gl.useProgram(rays);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  // Step 2: draw the moving disk, only while it can be seen.
  gl.useProgram(disk);
  gl.uniform1i(gl.getUniformLocation(disk, "firstHits"), 0);
  gl.uniform1i(gl.getUniformLocation(disk, "lastHit"), 1);
  const time = gl.getUniformLocation(disk, "time");
  const glow = gl.getUniformLocation(disk, "glow");
  let frame = 0;
  let lastDrawn = performance.now();
  let clock = lastDrawn / 1000;
  let energy = 0;

  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    if (now - lastDrawn < FRAME_MS - 2) return;
    // After a pause, carry on from where it stopped.
    const seconds = Math.min(Math.max(now - lastDrawn, 0), 100) / 1000;
    lastDrawn = now;
    // Change speed and brightness little by little, never in one jump.
    const space = readSpace(now);
    energy += (space.energy - energy) * (1 - Math.exp(-seconds / 0.7));
    clock = (clock + seconds * (1 + 1.8 * energy)) % LOOP_SECONDS;
    gl.uniform1f(time, clock);
    gl.uniform1f(glow, 1 + 0.6 * energy + 1.6 * space.flash);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const visibility = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry.isIntersecting) frame = requestAnimationFrame(draw);
  });
  visibility.observe(canvas);

  const stop = () => {
    cancelAnimationFrame(frame);
    visibility.disconnect();
    canvas.removeEventListener("webglcontextlost", handleLost);
  };
  const handleLost = () => {
    stop();
    onLost();
  };
  canvas.addEventListener("webglcontextlost", handleLost);

  return () => {
    stop();
    release();
  };
}

function createProgram(gl: WebGL2RenderingContext, fragmentShader: string): WebGLProgram | null {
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
    const problem = gl.getShaderInfoLog(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.warn("Black hole:", problem);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}
