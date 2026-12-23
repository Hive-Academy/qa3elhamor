/**
 * The shapes the page's code symbols gather into (code-field.ts). Each is a cloud of points in a
 * box whose half height is 1, so the field can place it at any size. Flat shapes are drawn once
 * on a small off-screen canvas and sampled, which keeps every shape a few readable lines.
 */

export type ShapeName =
  'sphere' | 'play' | 'ankh' | 'cup' | 'house' | 'branch' | 'name';

export interface Shape {
  /** x, y (up), z per point. */
  readonly points: Float32Array;
  /** Half width over half height, to fit the shape into its place on the page. */
  readonly aspect: number;
  /** 1 turns all the way round; less is how far a flat shape sways, so its edge never shows. */
  readonly turn: number;
  /** Symbol size against the usual one: fine letters need finer symbols. */
  readonly grain: number;
}

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** Always the same numbers, so the shapes are the ones that were checked. */
export const dice = (seed: number): (() => number) => {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
};

/** A point with this z has no place in the shape: it stays on the margins (code-field.ts). */
const SPARE = 9;

const sphere = (total: number): Shape => {
  const rnd = dice(7);
  const points = new Float32Array(total * 3);
  // The rest wait for the name, the one shape that needs them all.
  const count = Math.round(total * 0.6);
  for (let i = count; i < total; i += 1) points[i * 3 + 2] = SPARE;
  const onRings = Math.floor(count * 0.14);
  const golden = Math.PI * (3 - Math.sqrt(5));
  const radius = 0.78;
  for (let i = 0; i < count; i += 1) {
    if (i < onRings) {
      // Two tilted orbits, like the agents that circled the first version of this sphere.
      const [tilt, lean, r] = i % 2 ? [1.15, 0.35, 1.0] : [-0.95, -0.55, 0.93];
      const a = (i / onRings) * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const y = -z * Math.sin(tilt);
      points.set(
        [
          x * Math.cos(lean) - y * Math.sin(lean),
          x * Math.sin(lean) + y * Math.cos(lean),
          z * Math.cos(tilt),
        ],
        i * 3,
      );
      continue;
    }
    const n = i - onRings;
    const y = 1 - (n / (count - onRings - 1)) * 2;
    const ring = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * n;
    const r = radius * (1 + (rnd() - 0.5) * 0.06);
    points.set(
      [Math.cos(theta) * ring * r, y * r, Math.sin(theta) * ring * r],
      i * 3,
    );
  }
  return { points, aspect: 1, turn: 1, grain: 1 };
};

/** Room each symbol gets, as a share of the shape's half height, so they stay readable. */
const ROOM = 0.037;

/** Points spread evenly over whatever `draw` paints, in a box `aspect` wide and 1 high (halves). */
const drawn = (
  count: number,
  aspect: number,
  depth: number,
  draw: (ctx: Ctx) => void,
  grain = 1,
): Shape => {
  const half = grain < 1 ? 256 : 128;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(half * 2 * aspect);
  canvas.height = half * 2;
  const points = new Float32Array(count * 3);
  // A wide shape sways less, or its far end would shrink too much.
  const turn = Math.min(0.4, 0.38 / aspect);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { points, aspect, turn, grain };
  ctx.translate(canvas.width / 2, half);
  ctx.scale(half, half);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  draw(ctx);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);

  let painted = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] >= 128) painted += 1;
  const wanted = Math.min(
    count,
    Math.round(painted / (half * half) / (ROOM * grain) ** 2),
  );

  // A low-discrepancy walk over the box: even coverage with no clumps and no grid.
  const g = 1.324717957244746;
  const rnd = dice(41);
  let found = 0;
  for (let i = 1; found < wanted && i < count * 400; i += 1) {
    const u = (0.5 + i / g) % 1;
    const v = (0.5 + i / (g * g)) % 1;
    const x = Math.floor(u * canvas.width);
    const y = Math.floor(v * canvas.height);
    if (data[(y * canvas.width + x) * 4 + 3] < 128) continue;
    points.set(
      [(u * 2 - 1) * aspect, 1 - v * 2, (rnd() - 0.5) * depth],
      found * 3,
    );
    found += 1;
  }
  for (let i = found; i < count; i += 1) points[i * 3 + 2] = SPARE;
  return { points, aspect, turn, grain };
};

const line = (ctx: Ctx, width: number, path: string): void => {
  ctx.lineWidth = width;
  ctx.stroke(new Path2D(path));
};

const play = (count: number): Shape =>
  drawn(count, 1.42, 0.3, (ctx) => {
    ctx.beginPath();
    ctx.roundRect(-1.36, -0.94, 2.72, 1.88, 0.46);
    ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineWidth = 0.14;
    const triangle = new Path2D('M-0.34 -0.46 L0.5 0 L-0.34 0.46 Z');
    ctx.fill(triangle);
    ctx.stroke(triangle);
  });

const ankh = (count: number): Shape =>
  drawn(count, 0.72, 0.26, (ctx) => {
    ctx.lineWidth = 0.2;
    ctx.beginPath();
    ctx.ellipse(0, -0.5, 0.3, 0.38, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.fill(new Path2D('M-0.09 -0.12 L0.09 -0.12 L0.17 0.97 L-0.17 0.97 Z'));
    ctx.fill(
      new Path2D(
        'M-0.68 -0.16 L-0.08 -0.09 L0.08 -0.09 L0.68 -0.16 L0.68 0.18 L0.08 0.11 L-0.08 0.11 L-0.68 0.18 Z',
      ),
    );
  });

/** 2hwa's mark: a cup seen from above, steam, and the two braces that hold it. */
const cup = (count: number): Shape =>
  drawn(count, 1.2, 0.24, (ctx) => {
    ctx.scale(1 / 25, 1 / 25);
    ctx.translate(-32, -28.5);
    ctx.beginPath();
    ctx.arc(32, 35, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(32, 35, 11.4, 0, Math.PI * 2);
    ctx.stroke();
    line(ctx, 2.2, 'M29 17C26 13 31 10 28 6 M35 17C32 13 37 10 34 6');
    line(
      ctx,
      3.6,
      'M16.2 20C9 20 9 23.6 9 26.6V32.6C9 34.4 6.5 35 3.6 35 6.5 35 9 35.6 9 37.4V43.4C9 46.4 9 50 16.2 50 M47.8 20C55 20 55 23.6 55 26.6V32.6C55 34.4 57.5 35 60.4 35 57.5 35 55 35.6 55 37.4V43.4C55 46.4 55 50 47.8 50',
    );
  });

/** Dar means house: a roof, walls and an arched door. */
const house = (count: number): Shape =>
  drawn(count, 1.08, 0.3, (ctx) => {
    line(ctx, 0.17, 'M-0.96 -0.06 L0 -0.86 L0.96 -0.06');
    line(ctx, 0.17, 'M-0.68 -0.1 V0.88 H0.68 V-0.1');
    line(ctx, 0.13, 'M-0.24 0.86 V0.36 A0.24 0.26 0 0 1 0.24 0.36 V0.86');
  });

const branch = (count: number): Shape =>
  drawn(count, 0.86, 0.26, (ctx) => {
    line(ctx, 0.15, 'M-0.5 -0.42 V0.42');
    line(ctx, 0.15, 'M0.52 -0.3 C0.52 0.24 -0.5 -0.06 -0.5 0.44');
    for (const [x, y] of [
      [-0.5, -0.68],
      [-0.5, 0.68],
      [0.52, -0.56],
    ]) {
      ctx.lineWidth = 0.15;
      ctx.beginPath();
      ctx.arc(x, y, 0.21, 0, Math.PI * 2);
      ctx.stroke();
    }
  });

/**
 * The name, in the page's plain Arabic letters. The logo's calligraphy is too tight for symbols:
 * its dal closes up against the alef. The symbols are finer here and it hardly sways, since the
 * dots and joins are what make it readable. Where there is little width it takes two lines.
 */
const name = (count: number, text: string, narrow: boolean): Shape => {
  const lines = narrow ? text.split(' ') : [text];
  const aspect = narrow ? 1.2 : 2.55;
  const shape = drawn(
    count,
    aspect,
    0.04,
    (ctx) => {
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      // Text at a unit scale is hinted away to nothing, so it is drawn large and scaled down.
      ctx.font = "700 100px 'Alexandria Arabic', sans-serif";
      const rows = lines.map((line) => {
        const size = ctx.measureText(line);
        return {
          line,
          width: size.width,
          up: size.actualBoundingBoxAscent,
          down: size.actualBoundingBoxDescent,
        };
      });
      const gap = 22;
      const tall =
        rows.reduce((sum, row) => sum + row.up + row.down, 0) +
        gap * (rows.length - 1);
      const wide = Math.max(...rows.map((row) => row.width));
      const fit = Math.min((aspect * 1.96) / wide, 1.96 / tall);
      ctx.scale(fit, fit);
      let top = -tall / 2;
      for (const row of rows) {
        ctx.fillText(row.line, 0, top + row.up);
        top += row.up + row.down + gap;
      }
    },
    0.5,
  );
  return { ...shape, turn: 0.05 };
};

export const buildShape = (
  shape: ShapeName,
  count: number,
  text: string,
  narrow = false,
): Shape =>
  shape === 'name'
    ? name(count, text, narrow)
    : { sphere, play, ankh, cup, house, branch }[shape](count);
