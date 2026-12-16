/**
 * The hero's particle shape: a slowly turning sphere of points that breathes, with a few small
 * "agents" circling it on tilted orbits. It is drawn on a 2D canvas with no library, in the
 * page's accent colour, and follows the pointer a little on devices with a mouse.
 *
 * Progressive enhancement only: without this script the canvas stays empty. It stops drawing
 * while the hero is off screen or the tab is hidden, and draws a single still frame when the
 * visitor asks for reduced motion.
 */

interface Point {
  x: number;
  y: number;
  z: number;
  /** A per-point phase so the surface ripples unevenly. */
  seed: number;
}

interface Orbit {
  tiltX: number;
  tiltZ: number;
  radius: number;
  speed: number;
  phase: number;
}

const TAU = Math.PI * 2;

/** Points spread evenly over a unit sphere (a Fibonacci lattice). */
const spherePoints = (count: number): Point[] => {
  const golden = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: count }, (_, i) => {
    const y = 1 - (i / (count - 1)) * 2;
    const ring = Math.sqrt(1 - y * y);
    const theta = golden * i;
    return {
      x: Math.cos(theta) * ring,
      y,
      z: Math.sin(theta) * ring,
      seed: (i * 0.618034) % 1,
    };
  });
};

const ORBITS: Orbit[] = [
  { tiltX: 1.15, tiltZ: 0.35, radius: 1.22, speed: 0.42, phase: 0 },
  { tiltX: -0.75, tiltZ: -0.6, radius: 1.32, speed: -0.3, phase: 2.1 },
  { tiltX: 0.25, tiltZ: 1.2, radius: 1.15, speed: 0.55, phase: 4.2 },
];

const readColour = (name: string, fallback: string): string =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() ||
  fallback;

/** "#1b6f53" or "rgb(27 111 83)" to [r, g, b]. */
const toRgb = (colour: string): [number, number, number] => {
  const hex = /^#([\da-f]{6})$/i.exec(colour);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const parts = colour.match(/\d+(\.\d+)?/g)?.map(Number) ?? [];
  return parts.length >= 3 ? [parts[0], parts[1], parts[2]] : [27, 111, 83];
};

export const setUpHeroOrb = (): void => {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-hero-orb]');
  const hero = canvas?.closest<HTMLElement>('.hero');
  const ctx = canvas?.getContext('2d');
  if (!canvas || !hero || !ctx) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const darkScheme = window.matchMedia('(prefers-color-scheme: dark)');

  let accent = toRgb(readColour('--accent', '#1b6f53'));
  let ink = toRgb(readColour('--ink', '#131816'));
  const refreshColours = (): void => {
    accent = toRgb(readColour('--accent', '#1b6f53'));
    ink = toRgb(readColour('--ink', '#131816'));
    if (!running) draw(lastTime);
  };

  let width = 0;
  let height = 0;
  let points = spherePoints(900);

  const resize = (): void => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Fewer points on small screens keeps phones cool.
    const count = width < 360 ? 520 : 900;
    if (points.length !== count) points = spherePoints(count);
    if (!running) draw(lastTime);
  };

  // Pointer, in -1..1 across the hero, eased towards its target every frame.
  const pointer = { x: 0, y: 0, tx: 0, ty: 0, px: -9999, py: -9999 };
  const onPointerMove = (event: PointerEvent): void => {
    const box = hero.getBoundingClientRect();
    pointer.tx = ((event.clientX - box.left) / box.width) * 2 - 1;
    pointer.ty = ((event.clientY - box.top) / box.height) * 2 - 1;
    const c = canvas.getBoundingClientRect();
    pointer.px = event.clientX - c.left;
    pointer.py = event.clientY - c.top;
  };
  const onPointerLeave = (): void => {
    pointer.tx = 0;
    pointer.ty = 0;
    pointer.px = -9999;
    pointer.py = -9999;
  };

  let lastTime = 0;
  let running = false;
  let frame = 0;

  const draw = (time: number): void => {
    lastTime = time;
    const t = time / 1000;
    ctx.clearRect(0, 0, width, height);
    if (width === 0) return;

    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;

    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.min(width, height) * 0.24;
    const perspective = 4.5;

    const spin = t * 0.12 + pointer.x * 0.5;
    const tilt = -0.35 + pointer.y * 0.3;
    const cosS = Math.cos(spin);
    const sinS = Math.sin(spin);
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);

    const project = (
      x: number,
      y: number,
      z: number,
    ): { sx: number; sy: number; depth: number; scale: number } => {
      // Turn around the vertical axis, then tip towards the viewer.
      const x1 = x * cosS + z * sinS;
      const z1 = -x * sinS + z * cosS;
      const y1 = y * cosT - z1 * sinT;
      const z2 = y * sinT + z1 * cosT;
      const scale = perspective / (perspective - z2);
      return {
        sx: cx + x1 * radius * scale,
        sy: cy + y1 * radius * scale,
        depth: (z2 + 1.5) / 3,
        scale,
      };
    };

    const [ar, ag, ab] = accent;
    const [ir, ig, ib] = ink;
    const dark = darkScheme.matches;

    // The breathing sphere.
    for (const p of points) {
      const wave =
        Math.sin(p.x * 3.1 + t * 0.9) * Math.cos(p.y * 2.7 - t * 0.7) +
        Math.sin(p.z * 2.3 + t * 0.6 + p.seed * TAU) * 0.6;
      const r = 1 + wave * 0.075;
      const { sx, sy, depth, scale } = project(p.x * r, p.y * r, p.z * r);

      let dx = sx;
      let dy = sy;
      // Points near the pointer drift away from it.
      const ox = sx - pointer.px;
      const oy = sy - pointer.py;
      const dist2 = ox * ox + oy * oy;
      if (dist2 < 6400) {
        const push = (1 - Math.sqrt(dist2) / 80) * 14;
        const d = Math.sqrt(dist2) || 1;
        dx += (ox / d) * push;
        dy += (oy / d) * push;
      }

      const front = Math.max(0, Math.min(1, depth));
      const size = (0.6 + front * 1.5) * scale;
      // Far points fade towards ink, near points glow in the accent colour.
      const mix = 0.35 + front * 0.65;
      const red = Math.round(ir + (ar - ir) * mix);
      const green = Math.round(ig + (ag - ig) * mix);
      const blue = Math.round(ib + (ab - ib) * mix);
      const alpha = (dark ? 0.18 : 0.12) + front * (dark ? 0.72 : 0.68);
      ctx.fillStyle = `rgba(${red},${green},${blue},${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(dx, dy, size, 0, TAU);
      ctx.fill();
    }

    // Orbits and the agents travelling on them.
    for (const orbit of ORBITS) {
      const cosX = Math.cos(orbit.tiltX);
      const sinX = Math.sin(orbit.tiltX);
      const cosZ = Math.cos(orbit.tiltZ);
      const sinZ = Math.sin(orbit.tiltZ);
      const along = (a: number): [number, number, number] => {
        const x0 = Math.cos(a) * orbit.radius;
        const z0 = Math.sin(a) * orbit.radius;
        const y1 = -z0 * sinX;
        const z1 = z0 * cosX;
        return [x0 * cosZ - y1 * sinZ, x0 * sinZ + y1 * cosZ, z1];
      };

      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${ar},${ag},${ab},${dark ? 0.16 : 0.13})`;
      ctx.beginPath();
      for (let i = 0; i <= 96; i += 1) {
        const [x, y, z] = along((i / 96) * TAU);
        const { sx, sy } = project(x, y, z);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();

      const head = orbit.phase + t * orbit.speed;
      // A short fading trail behind each agent.
      for (let k = 14; k >= 0; k -= 1) {
        const a = head - Math.sign(orbit.speed) * k * 0.045;
        const [x, y, z] = along(a);
        const { sx, sy, depth, scale } = project(x, y, z);
        const fade = 1 - k / 15;
        ctx.fillStyle = `rgba(${ar},${ag},${ab},${(fade * (0.35 + depth * 0.6)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, (k === 0 ? 3.4 : 2.2 * fade) * scale, 0, TAU);
        ctx.fill();
      }
      const [hx, hy, hz] = along(head);
      const lead = project(hx, hy, hz);
      const glow = ctx.createRadialGradient(
        lead.sx,
        lead.sy,
        0,
        lead.sx,
        lead.sy,
        16 * lead.scale,
      );
      glow.addColorStop(0, `rgba(${ar},${ag},${ab},0.35)`);
      glow.addColorStop(1, `rgba(${ar},${ag},${ab},0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lead.sx, lead.sy, 16 * lead.scale, 0, TAU);
      ctx.fill();
    }
  };

  const loop = (time: number): void => {
    draw(time);
    if (running) frame = requestAnimationFrame(loop);
  };

  let heroVisible = true;
  const update = (): void => {
    const shouldRun = heroVisible && !document.hidden && !reducedMotion.matches;
    if (shouldRun && !running) {
      running = true;
      frame = requestAnimationFrame(loop);
    } else if (!shouldRun && running) {
      running = false;
      cancelAnimationFrame(frame);
    }
    if (!running) draw(lastTime || 4000);
  };

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    heroVisible = entry.isIntersecting;
    update();
  }).observe(hero);
  document.addEventListener('visibilitychange', update);
  reducedMotion.addEventListener('change', update);
  darkScheme.addEventListener('change', refreshColours);

  if (finePointer.matches) {
    hero.addEventListener('pointermove', onPointerMove, { passive: true });
    hero.addEventListener('pointerleave', onPointerLeave);
  }

  resize();
  canvas.classList.add('is-ready');
  update();
};
