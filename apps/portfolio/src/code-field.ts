/**
 * The page's identity: a cloud of code symbols that lives behind the whole page. As a section
 * with a `[data-stage]` place comes into view the symbols gather there into that section's
 * shape (a sphere, a play button, an ankh, a cup held by braces, a house, a branch, the name),
 * and between sections they loosen and drift along the page's side margins, off the text.
 *
 * Plain WebGL, one draw call, no library. Progressive enhancement only: without WebGL or
 * JavaScript the page is complete without it. It stops with the tab, and with reduced motion
 * it shows each shape already formed and still.
 */
import { buildShape, dice, type Shape, type ShapeName } from './code-shapes.js';

const TOKENS =
  '{ } ( ) < > / ; = + * & [ ] # $ _ 0 1 => if fn && </ {} () :: != let for new git'.split(
    ' ',
  );

const VERTEX = `
attribute vec3 a, b;
attribute vec4 rnd;
uniform vec4 from, to;      // x, y (px, from the top left), half height (px), turn
uniform float leave, arrive, time, margin, quiet, scale;
uniform vec2 grain;         // symbol size in each of the two shapes
uniform vec2 res, mouse, turn;
uniform vec3 from1, from2, to1, to2;
varying vec4 colour;
varying float glyph, roll;

vec3 place(vec3 p, vec4 at) {
  float round = step(.5, at.w);
  float angle = mix((sin(time * .4) + turn.x * .7) * at.w, time * .16 + turn.x * .5, round);
  float tip = mix(turn.y * .14, -.3 + turn.y * .25, round);
  if (at.w > .5) p *= 1. + .022 * sin(p.x * 4. + time * .9) * cos(p.y * 3.4 - time * .7);
  float c = cos(angle), s = sin(angle);
  p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);
  c = cos(tip); s = sin(tip);
  p = vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c);
  float near = 4.6 / (4.6 - p.z);
  return vec3(at.x + p.x * at.z * near, at.y - p.y * at.z * near, p.z);
}

void main() {
  float lag = rnd.x * .45;
  float gone = smoothstep(lag, lag + .55, leave);
  float here = smoothstep(lag, lag + .55, arrive);
  
  // Symbols the shape has no room for wait on the margins, and only a few of them show.
  float spareA = step(5., a.z), spareB = step(5., b.z), few = step(rnd.x, .03);
  vec3 p = place(a * (1. - spareA), from), q = place(b * (1. - spareB), to);
  float side = step(.5, rnd.y);
  float drift = fract(rnd.w + time * .006 * (.4 + rnd.z));
  vec2 rail = vec2(mix(margin * (.1 + .68 * rnd.z), res.x - margin * (.1 + .68 * rnd.z), side), drift * res.y);
  rail.x += sin(time * .3 + rnd.x * 40.) * 5.;

  gone = max(gone, spareA);
  here *= 1. - spareB;
  float loose = gone * (1. - here);
  vec2 at = mix(mix(p.xy, rail, gone), q.xy, here);
  // A curl on the way, so they stream instead of sliding in straight lines.
  at += loose * (1. - loose) * 4. * vec2(sin(rnd.w * 40.), cos(rnd.z * 40.)) * 46.;

  vec2 off = at - mouse;
  float d = length(off);
  at += (1. - smoothstep(0., 96., d)) * 20. * off / max(d, 1.);

  float z = mix(mix(p.z, 0., gone), q.z, here);
  float depth = clamp(z * .6 + .55, 0., 1.);
  float r = mix(from.z, to.z, step(.5, here));
  float size = mix(clamp(r * .06, 8., 16.) * mix(grain.x, grain.y, step(.5, here)) * (.72 + .5 * rnd.z) * (.75 + .5 * depth), 11., loose);
  gl_Position = vec4(at.x / res.x * 2. - 1., 1. - at.y / res.y * 2., 0., 1.);
  gl_PointSize = size * scale;

  vec3 one = mix(from1, to1, here), two = mix(from2, to2, here);
  vec3 tone = mix(one, two, step(.7, rnd.y * .6 + rnd.x * .5));
  float turning = step(.5, mix(from.w, to.w, step(.5, here)));
  float formed = mix(.62 + .38 * depth, .1 + .9 * depth * depth, turning);
  // Spare symbols fade, but for a few.
  float spare = mix(spareA, spareB, smoothstep(.2, .8, arrive));
  // On a long section with no shape most of them fade too, so the margins stay calm.
  float idle = smoothstep(.85, 1., leave) * (1. - smoothstep(0., .15, arrive));
  float waiting = quiet * (.35 + .65 * rnd.y) * mix(1., few, spare) * mix(1., step(rnd.x, .1), idle);
  // On the way they may cross a paragraph, so they are at their faintest there.
  float shown = mix(formed, waiting, loose) * (1. - .78 * 4. * loose * (1. - loose));
  // Finer symbols have thinner strokes, so they get more ink.
  colour = vec4(tone, shown * mix(1., 2., (1. - loose) * step(mix(grain.x, grain.y, step(.5, here)), .9)));
  glyph = floor(rnd.z * 31.99);
  roll = (rnd.w - .5) * mix(.7, 2., loose);
}`;

const FRAGMENT = `
precision mediump float;
uniform sampler2D atlas;
varying vec4 colour;
varying float glyph, roll;
void main() {
  vec2 q = gl_PointCoord - .5;
  float c = cos(roll), s = sin(roll);
  q = mat2(c, -s, s, c) * q;
  if (max(abs(q.x), abs(q.y)) > .5) discard;
  vec2 cell = vec2(mod(glyph, 8.), floor(glyph / 8.));
  float ink = min(texture2D(atlas, (cell + q + .5) / vec2(8., 4.)).a * colour.a, 1.);
  if (ink < .02) discard;
  gl_FragColor = vec4(colour.rgb * ink, ink);
}`;

interface Stage {
  readonly element: HTMLElement;
  readonly shape: Shape;
  readonly buffer: WebGLBuffer;
  first: Rgb;
  second: Rgb;
  /** Centre in page pixels, and half height. */
  x: number;
  y: number;
  r: number;
}

type Rgb = readonly [number, number, number];

const clamp = (value: number): number => Math.min(1, Math.max(0, value));

const hexToRgb = (value: string): Rgb => {
  const n = parseInt(
    /^#([\da-f]{6})$/i.exec(value.trim())?.[1] ?? '1b6f53',
    16,
  );
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/** The symbols, white on clear, in an 8 by 4 sheet the shader picks from and tints. */
const symbolSheet = (): HTMLCanvasElement => {
  const cell = 64;
  const sheet = document.createElement('canvas');
  sheet.width = cell * 8;
  sheet.height = cell * 4;
  const ctx = sheet.getContext('2d');
  if (!ctx) return sheet;
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  TOKENS.forEach((token, i) => {
    const size = token.length === 1 ? 56 : token.length === 2 ? 40 : 30;
    ctx.font = `700 ${size}px 'JetBrains Mono Variable', ui-monospace, Menlo, monospace`;
    ctx.fillText(
      token,
      (i % 8) * cell + cell / 2,
      Math.floor(i / 8) * cell + cell / 2 + 2,
    );
  });
  return sheet;
};

const compile = (
  gl: WebGLRenderingContext,
  vertex: string,
  fragment: string,
): WebGLProgram | null => {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
};

/**
 * Where the page is between two places, as `index + progress`: up to .5 the symbols leave the
 * first one, from .5 they arrive at the next. In between, on a long section, it rests at .5.
 */
export const positionBetween = (
  centres: readonly number[],
  middle: number,
  height: number,
): number => {
  let i = 0;
  while (i < centres.length - 1 && centres[i + 1] <= middle) i += 1;
  if (i >= centres.length - 1) return Math.max(0, centres.length - 1);
  const gap = centres[i + 1] - centres[i];
  const travelled = middle - centres[i];
  const leaveFrom = Math.min(height * 0.26, gap * 0.3);
  const arriveBy = gap - Math.min(height * 0.3, gap * 0.3);
  const half = (leaveFrom + arriveBy) / 2;
  const leftBy = Math.min(leaveFrom + height * 0.45, half);
  const arriveFrom = Math.max(arriveBy - height * 0.5, half);
  const leave = clamp(
    (travelled - leaveFrom) / Math.max(leftBy - leaveFrom, 1),
  );
  const arrive = clamp(
    (travelled - arriveFrom) / Math.max(arriveBy - arriveFrom, 1),
  );
  return i + (leave + arrive) / 2;
};

export const setUpCodeField = async (): Promise<void> => {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-code-field]');
  const places = [...document.querySelectorAll<HTMLElement>('[data-stage]')];
  const gl = canvas?.getContext('webgl', {
    alpha: true,
    antialias: false,
    depth: false,
    powerPreference: 'low-power',
  });
  if (!canvas || !gl || places.length === 0) return;
  const program = compile(gl, VERTEX, FRAGMENT);
  if (!program) return;

  const name = canvas.dataset['name'] ?? '';
  // The symbols and the name are drawn with the page's own fonts.
  await Promise.all([
    document.fonts.load("700 56px 'JetBrains Mono Variable'", '{}'),
    document.fonts.load("700 100px 'Alexandria Arabic'", name),
  ]).catch(() => undefined);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const small = window.matchMedia('(max-width: 820px)');
  // Fewer symbols on small screens keeps phones cool.
  const count = small.matches ? 2200 : 4600;

  gl.useProgram(program);
  const uniform = (key: string): WebGLUniformLocation | null =>
    gl.getUniformLocation(program, key);
  const u = Object.fromEntries(
    'from to leave arrive time margin quiet scale grain res mouse turn from1 from2 to1 to2'
      .split(' ')
      .map((key) => [key, uniform(key)]),
  );
  const slots = {
    a: gl.getAttribLocation(program, 'a'),
    b: gl.getAttribLocation(program, 'b'),
    rnd: gl.getAttribLocation(program, 'rnd'),
  };
  const upload = (data: Float32Array): WebGLBuffer => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return buffer;
  };
  const feed = (slot: number, buffer: WebGLBuffer, size: number): void => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, size, gl.FLOAT, false, 0, 0);
  };

  const rnd = dice(97);
  feed(slots.rnd, upload(Float32Array.from({ length: count * 4 }, rnd)), 4);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    symbolSheet(),
  );
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR,
  );
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const stages: Stage[] = places.map((element) => {
    const shape = buildShape(
      (element.dataset['stage'] ?? 'sphere') as ShapeName,
      count,
      name,
      element.clientWidth < 520,
    );
    return {
      element,
      shape,
      buffer: upload(shape.points),
      first: [0, 0, 0],
      second: [0, 0, 0],
      x: 0,
      y: 0,
      r: 0,
    };
  });

  let width = 0;
  let height = 0;
  let scale = 1;
  let margin = 0;

  const measure = (): void => {
    scale = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const text = document.querySelector('.site-footer .container');
    const inset = text
      ? parseFloat(getComputedStyle(text).paddingLeft) +
        text.getBoundingClientRect().left
      : 0;
    margin = Math.max(inset, 18);
    for (const stage of stages) {
      const rect = stage.element.getBoundingClientRect();
      stage.x = rect.left + rect.width / 2;
      stage.y = rect.top + window.scrollY + rect.height / 2;
      stage.r =
        Math.min(rect.height / 2, rect.width / 2 / stage.shape.aspect) * 0.94;
      const style = getComputedStyle(stage.element);
      stage.first = hexToRgb(style.getPropertyValue('--p1'));
      stage.second = hexToRgb(style.getPropertyValue('--p2'));
    }
  };

  const pointer = { x: -9999, y: -9999, tx: 0, ty: 0, ex: 0, ey: 0 };
  // Starts loose on the margins, so the first thing a visitor sees is the sphere gathering.
  let position = -0.5;
  let clock = 0;
  let last = 0;

  const draw = (now: number): void => {
    const seconds = Math.min((now - last) / 1000 || 0, 0.05);
    last = now;
    const still = reducedMotion.matches;
    const top = window.scrollY;
    const target = positionBetween(
      stages.map((stage) => stage.y),
      top + height / 2,
      height,
    );
    if (still) {
      position = Math.round(target);
    } else {
      clock += seconds;
      position +=
        (target - position) *
        (1 - Math.exp(-seconds * (position < 0 ? 2.2 : 6)));
      pointer.ex += (pointer.tx - pointer.ex) * 0.05;
      pointer.ey += (pointer.ty - pointer.ey) * 0.05;
    }

    const i = Math.max(0, Math.min(Math.floor(position), stages.length - 1));
    const from = stages[i];
    const to = position < 0 ? from : (stages[i + 1] ?? from);
    const progress = position < 0 ? position + 1 : position - i;

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    feed(slots.a, from.buffer, 3);
    feed(slots.b, to.buffer, 3);
    gl.uniform4f(u['from'], from.x, from.y - top, from.r, from.shape.turn);
    gl.uniform4f(u['to'], to.x, to.y - top, to.r, to.shape.turn);
    gl.uniform3f(u['from1'], ...from.first);
    gl.uniform3f(u['from2'], ...from.second);
    gl.uniform3f(u['to1'], ...to.first);
    gl.uniform3f(u['to2'], ...to.second);
    gl.uniform1f(u['leave'], clamp(progress * 2));
    gl.uniform1f(u['arrive'], clamp(progress * 2 - 1));
    gl.uniform1f(u['time'], clock);
    gl.uniform1f(u['margin'], margin);
    // On a phone the margins are a finger wide, so what waits there is barely visible.
    gl.uniform1f(u['quiet'], margin > 60 ? 0.42 : 0.12);
    gl.uniform1f(u['scale'], scale);
    gl.uniform2f(u['grain'], from.shape.grain, to.shape.grain);
    gl.uniform2f(u['res'], width, height);
    gl.uniform2f(u['mouse'], pointer.x, pointer.y);
    gl.uniform2f(u['turn'], pointer.ex, pointer.ey);
    gl.drawArrays(gl.POINTS, 0, count);
  };

  let running = false;
  const loop = (now: number): void => {
    if (!running) return;
    draw(now);
    requestAnimationFrame(loop);
  };
  const update = (): void => {
    const run = !document.hidden && !reducedMotion.matches;
    if (run && !running) {
      running = true;
      last = performance.now();
      requestAnimationFrame(loop);
    } else if (!run) {
      running = false;
      draw(performance.now());
    }
  };
  const refresh = (): void => {
    measure();
    if (!running) draw(performance.now());
  };

  new ResizeObserver(refresh).observe(document.body);
  window.addEventListener('resize', refresh, { passive: true });
  window.addEventListener(
    'scroll',
    () => {
      if (!running) draw(performance.now());
    },
    { passive: true },
  );
  document.addEventListener('visibilitychange', update);
  reducedMotion.addEventListener('change', update);
  window
    .matchMedia('(prefers-color-scheme: dark)')
    .addEventListener('change', refresh);
  canvas.addEventListener('webglcontextlost', () => {
    running = false;
    canvas.hidden = true;
  });
  if (finePointer.matches) {
    window.addEventListener(
      'pointermove',
      (event) => {
        pointer.x = event.clientX;
        pointer.y = event.clientY;
        pointer.tx = (event.clientX / width) * 2 - 1;
        pointer.ty = (event.clientY / height) * 2 - 1;
      },
      { passive: true },
    );
    document.documentElement.addEventListener('pointerleave', () => {
      pointer.x = pointer.y = -9999;
      pointer.tx = pointer.ty = 0;
    });
  }

  measure();
  document.documentElement.classList.add('has-code-field');
  update();
};
