import { clamp, rand, smooth } from "./math";
import { css, mix, type Light, type Rgb, type Tokens } from "./palette";
import { FLAGS, elevation } from "./timeline";

/** Everything is drawn in world units: the view is always at least 900 units high. */
export interface View {
  ctx: CanvasRenderingContext2D;
  W: number;
  H: number;
  /** Units walked. */
  cam: number;
  /** Where the traveller stands on screen. */
  stand: number;
  time: number;
  p: number;
  light: Light;
  tokens: Tokens;
}

const STEP = 10;
export const groundLevel = ({ H }: View) => H * 0.82;
const bumps = (x: number) => 20 * Math.sin(x * 0.0042) + 9 * Math.sin(x * 0.0113 + 1);
/** Height on screen of the path, `x` units along the walk. */
export const pathY = (view: View, x: number) =>
  groundLevel(view) - (elevation(x) - elevation(view.cam)) + bumps(x);
export const toScreen = (view: View, x: number) => view.stand + x - view.cam;

const puff = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number) => {
  ctx.beginPath();
  for (const [dx, dy, r] of [
    [-70, 0, 26],
    [-34, -16, 36],
    [8, -26, 44],
    [48, -12, 34],
    [80, 0, 24],
  ] as const) {
    ctx.moveTo(x + (dx + r) * size, y + dy * size);
    ctx.arc(x + dx * size, y + dy * size, r * size, 0, Math.PI * 2);
  }
  ctx.rect(x - 72 * size, y - 4 * size, 152 * size, 30 * size);
  ctx.fill();
};

export const drawSky = (view: View) => {
  const { ctx, W, H, light, time, cam, p, tokens } = view;
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.78);
  sky.addColorStop(0, css(light.top));
  sky.addColorStop(0.58, css(light.mid));
  sky.addColorStop(1, css(light.low));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // The sun: rises behind the far arch, hides in the storm, crosses by day, sets behind the summit.
  const day = smooth(0.5, 0.68, p);
  const set = smooth(0.68, 0.8, p);
  const x = W * (0.74 - 0.1 * smooth(0, 0.3, p) - 0.14 * day + 0.12 * set);
  const y = H * (0.56 - 0.14 * smooth(0, 0.25, p) - 0.16 * day + 0.34 * set);
  const strength = 1 - 0.85 * smooth(0.28, 0.36, p) * (1 - smooth(0.49, 0.56, p));
  const radius = 74 + 26 * set;
  const glow = ctx.createRadialGradient(x, y, radius * 0.6, x, y, radius * 7);
  glow.addColorStop(0, css(tokens("art-snow"), 0.75 * strength));
  glow.addColorStop(0.25, css(light.low, 0.4 * strength));
  glow.addColorStop(1, css(light.low, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  // Slow rays, strongest at sunrise and sunset
  const rays = 0.16 * strength * Math.max(1 - smooth(0.1, 0.3, p), smooth(0.68, 0.78, p));
  if (rays > 0.005) {
    const reach = Math.hypot(W, H);
    const beam = ctx.createRadialGradient(x, y, radius, x, y, reach * 0.8);
    beam.addColorStop(0, css(tokens("art-snow"), rays));
    beam.addColorStop(1, css(tokens("art-snow"), 0));
    ctx.fillStyle = beam;
    ctx.beginPath();
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2 + time * 0.025;
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
      ctx.lineTo(x + Math.cos(angle + 0.2) * reach, y + Math.sin(angle + 0.2) * reach);
    }
    ctx.fill();
  }
  ctx.fillStyle = css(mix(tokens("art-snow"), tokens("premium"), 0.35 + 0.5 * set), strength);
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  const gloom = smooth(0.26, 0.36, p) * (1 - smooth(0.48, 0.56, p));
  for (let i = 0; i < 9; i++) {
    const span = W + 500;
    const drift = i * 337 + time * (5 + i) - cam * (0.04 + 0.012 * i);
    const cx = (((drift % span) + span) % span) - 250;
    ctx.fillStyle = css(mix(tokens("art-snow"), light.top, 0.12 + gloom * 0.6), 0.34 + gloom * 0.3);
    puff(ctx, cx, H * (0.07 + 0.36 * rand(i + 3)), (0.8 + rand(i) * 1.1) * (1 + gloom * 0.6));
  }

  // Birds at dawn and by day.
  const birds = 1 - smooth(0.2, 0.3, p) + smooth(0.56, 0.62, p) * (1 - smooth(0.7, 0.76, p));
  if (birds > 0.01) {
    ctx.strokeStyle = css(light.near, 0.75 * birds);
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    for (let i = 0; i < 7; i++) {
      const bx = ((W * 0.5 + i * 44 + time * 22) % (W + 200)) - 60;
      const by = H * 0.3 + Math.abs(i - 3) * 22 + Math.sin(time * 0.8 + i) * 8;
      const flap = Math.sin(time * 6 + i * 1.3) * 8;
      ctx.beginPath();
      ctx.moveTo(bx - 15, by - flap);
      ctx.quadraticCurveTo(bx - 5, by - 5, bx, by);
      ctx.quadraticCurveTo(bx + 5, by - 5, bx + 15, by - flap);
      ctx.stroke();
    }
  }
};

/** Peaks with a lit side, a shaded side and snow. `depth` is how fast they pass. */
export const drawMountains = (
  view: View,
  depth: number,
  base: number,
  tall: number,
  haze: number,
) => {
  const { ctx, W, H, cam, light, tokens } = view;
  const gap = 330;
  const shift = cam * depth;
  const y0 = H * base + elevation(cam) * depth;
  const colour = mix(light.far, light.low, haze);
  const shade = mix(colour, light.near, 0.28);
  for (let i = Math.floor((shift - 500) / gap); i * gap < shift + W + 500; i++) {
    const seed = i + depth * 1000;
    const x = i * gap - shift + rand(seed) * 150;
    const height = tall * (0.62 + 0.6 * rand(seed + 9));
    const half = height * (0.95 + 0.3 * rand(seed + 4));
    const top = y0 - height;
    ctx.fillStyle = css(colour);
    ctx.beginPath();
    ctx.moveTo(x - half, H);
    ctx.lineTo(x - half, y0);
    ctx.lineTo(x - half * 0.42, y0 - height * 0.5);
    ctx.lineTo(x, top);
    ctx.lineTo(x + half * 0.5, y0 - height * 0.44);
    ctx.lineTo(x + half, y0);
    ctx.lineTo(x + half, H);
    ctx.fill();
    ctx.fillStyle = css(shade);
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x + half * 0.5, y0 - height * 0.44);
    ctx.lineTo(x + half, y0);
    ctx.lineTo(x + half * 0.16, y0);
    ctx.lineTo(x + half * 0.26, y0 - height * 0.3);
    ctx.lineTo(x + half * 0.06, y0 - height * 0.58);
    ctx.fill();
    ctx.fillStyle = css(mix(tokens("art-snow"), colour, 0.2 + haze * 0.4));
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x - half * 0.2, y0 - height * 0.765);
    ctx.lineTo(x - half * 0.08, y0 - height * 0.72);
    ctx.lineTo(x + half * 0.02, y0 - height * 0.79);
    ctx.lineTo(x + half * 0.11, y0 - height * 0.71);
    ctx.lineTo(x + half * 0.2, y0 - height * 0.776);
    ctx.fill();
  }
};

const pine = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  lit: string,
  dark: string,
) => {
  ctx.fillStyle = dark;
  ctx.fillRect(x - 3 * s, y - 14 * s, 6 * s, 18 * s);
  for (const [side, colour] of [
    [-1, lit],
    [1, dark],
  ] as const) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(x, y - 118 * s);
    for (const [dx, dy] of [
      [17, -78],
      [9, -78],
      [26, -44],
      [14, -44],
      [34, -10],
      [0, -10],
    ] as const) {
      ctx.lineTo(x + side * dx * s, y + dy * s);
    }
    ctx.fill();
  }
};
const roundTree = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  lit: string,
  dark: string,
) => {
  ctx.strokeStyle = dark;
  ctx.lineWidth = 6 * s;
  ctx.beginPath();
  ctx.moveTo(x, y + 4 * s);
  ctx.lineTo(x, y - 70 * s);
  ctx.moveTo(x, y - 34 * s);
  ctx.lineTo(x + 15 * s, y - 56 * s);
  ctx.stroke();
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(x, y - 78 * s, 33 * s, 42 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = lit;
  ctx.beginPath();
  ctx.ellipse(x - 7 * s, y - 84 * s, 22 * s, 31 * s, 0.1, 0, Math.PI * 2);
  ctx.fill();
};

/** Rolling land with trees on its edge. */
export const drawHills = (
  view: View,
  depth: number,
  base: number,
  swell: number,
  trees: number,
) => {
  const { ctx, W, H, cam, light } = view;
  const shift = cam * depth + depth * 900;
  const y0 = H * base + elevation(cam) * depth * 0.8;
  const edge = (x: number) =>
    y0 -
    swell * (Math.sin(x * 0.0031) + 0.5 * Math.sin(x * 0.0074 + 2) + 0.2 * Math.sin(x * 0.019));
  const colour = mix(light.far, light.near, 0.2 + depth * 0.95);
  const lit = css(mix(colour, light.low, 0.16));
  const dark = css(mix(colour, light.near, 0.55));

  for (let i = Math.floor((shift - 60) / 46); i * 46 < shift + W + 60; i++) {
    if (rand(i * 3 + depth) > trees) continue;
    const x = i * 46 + rand(i) * 30;
    const size = (0.36 + 0.4 * rand(i + 50)) * (0.6 + depth);
    const draw = rand(i + 7) > 0.35 ? pine : roundTree;
    draw(ctx, x - shift, edge(x) + 6, size, lit, dark);
  }
  const fill = ctx.createLinearGradient(0, y0 - swell * 1.6, 0, y0 + 260);
  fill.addColorStop(0, lit);
  fill.addColorStop(0.35, css(colour));
  fill.addColorStop(1, css(mix(colour, light.low, 0.3)));
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W + STEP; x += STEP) ctx.lineTo(x, edge(x + shift));
  ctx.lineTo(W, H);
  ctx.fill();
};

/** Still water in the valley, with the light lying on it. */
export const drawLake = (view: View, base: number) => {
  const { ctx, W, H, cam, light, time, tokens } = view;
  const y = H * base + elevation(cam) * 0.2;
  if (y > H) return;
  const water = ctx.createLinearGradient(0, y, 0, y + 110);
  water.addColorStop(0, css(mix(light.low, light.mid, 0.35)));
  water.addColorStop(1, css(mix(light.top, light.far, 0.4)));
  ctx.fillStyle = water;
  ctx.fillRect(0, y, W, H - y);
  ctx.strokeStyle = css(tokens("art-snow"), 0.5);
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0; i < 46; i++) {
    const row = rand(i + 11);
    const x = W * 0.7 + (rand(i + 4) - 0.5) * W * (0.2 + row * 0.5) + Math.sin(time * 0.7 + i) * 9;
    const length = 14 + 40 * rand(i + 30);
    ctx.moveTo(x - length, y + 6 + row * 74);
    ctx.lineTo(x + length, y + 6 + row * 74);
  }
  ctx.stroke();
};

/** Petals in the daylight, fireflies at dusk. */
export const drawAir = (view: View) => {
  const { ctx, W, H, time, cam, p, tokens } = view;
  const petals = 1 - smooth(0.26, 0.32, p) + smooth(0.55, 0.6, p) * (1 - smooth(0.68, 0.74, p));
  const fireflies = smooth(0.7, 0.77, p);
  for (let i = 0; i < 34; i++) {
    const span = W + 120;
    const x =
      ((((rand(i) * span + time * (16 + 30 * rand(i + 3)) - cam * (0.6 + rand(i + 6))) % span) +
        span) %
        span) -
      60;
    if (petals > 0.02 && i < 22) {
      const y = (rand(i + 40) * H + time * (22 + 18 * rand(i + 8))) % (H * 0.95);
      ctx.fillStyle = css(tokens(i % 3 ? "art-snow" : "art-clay"), 0.85 * petals);
      ctx.beginPath();
      ctx.ellipse(x, y, 7, 3.2, time * (0.6 + rand(i)) + i, 0, Math.PI * 2);
      ctx.fill();
    }
    if (fireflies > 0.02) {
      const y = H * (0.45 + 0.42 * rand(i + 70)) + Math.sin(time * 0.9 + i * 2) * 22;
      const pulse = fireflies * (0.35 + 0.65 * Math.max(0, Math.sin(time * 1.7 + i * 1.9)));
      const halo = ctx.createRadialGradient(x, y, 0, x, y, 17);
      halo.addColorStop(0, css(tokens("premium"), 0.95 * pulse));
      halo.addColorStop(0.2, css(tokens("premium"), 0.45 * pulse));
      halo.addColorStop(1, css(tokens("premium"), 0));
      ctx.fillStyle = halo;
      ctx.fillRect(x - 17, y - 17, 34, 34);
    }
  }
};

/** Mist between the layers; near the summit it becomes a sea of cloud below. */
export const drawMist = (view: View, base: number, strength: number) => {
  const { ctx, W, H, cam, light, tokens, time } = view;
  const high = smooth(3700, 5000, cam);
  const y = H * base;
  const mist = ctx.createLinearGradient(0, y - 90, 0, y + 150);
  const colour = mix(light.low, tokens("art-snow"), 0.25);
  mist.addColorStop(0, css(colour, 0));
  mist.addColorStop(0.6, css(colour, strength * (0.55 + 0.35 * high)));
  mist.addColorStop(1, css(colour, strength * 0.3));
  ctx.fillStyle = mist;
  ctx.fillRect(0, y - 90, W, 240);
  if (high < 0.02) return;
  ctx.fillStyle = css(mix(colour, light.mid, 0.2), 0.8 * high);
  for (let i = -1; i < W / 170 + 1; i++) {
    puff(
      ctx,
      i * 170 + ((time * 7 + base * 400) % 170),
      y + 62 + rand(i + base * 10) * 34,
      1.3 + rand(i) * 0.6,
    );
  }
};

export const drawGround = (view: View) => {
  const { ctx, W, H, cam, light, tokens, stand, time } = view;
  const left = cam - stand;
  const near = light.near;
  const deep = mix(near, tokens("art-ink"), 0.45);

  // Larger trees stand a little behind the path.
  for (let i = Math.floor((left - 200) / 210); i * 210 < left + W + 200; i++) {
    if (rand(i + 70) > 0.55) continue;
    const x = i * 210 + rand(i + 20) * 120;
    if (x > 4750 || FLAGS.some((flag) => Math.abs(flag - x) < 90)) continue;
    const size = 1.25 + rand(i + 5) * 0.95;
    const draw = rand(i + 31) > 0.4 ? pine : roundTree;
    draw(
      ctx,
      toScreen(view, x),
      pathY(view, x) + 4,
      size,
      css(mix(near, light.low, 0.2)),
      css(mix(near, deep, 0.5)),
    );
  }

  const fill = ctx.createLinearGradient(0, H * 0.74, 0, H);
  fill.addColorStop(0, css(mix(near, light.low, 0.1)));
  fill.addColorStop(1, css(deep));
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, H + 10);
  for (let x = 0; x <= W + STEP; x += STEP) ctx.lineTo(x, pathY(view, left + x));
  ctx.lineTo(W, H + 10);
  ctx.fill();

  ctx.lineCap = "round";
  for (const [offset, width, colour] of [
    [13, 24, mix(tokens("art-sand"), near, 0.45)],
    [9, 15, mix(tokens("art-sand"), light.low, 0.35)],
  ] as const) {
    ctx.strokeStyle = css(colour);
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let x = -STEP; x <= W + STEP; x += STEP) ctx.lineTo(x, pathY(view, left + x) + offset);
    ctx.stroke();
  }

  // Grass and flowers, moving in the wind.
  const blooms = [tokens("art-clay"), tokens("premium"), tokens("art-snow")];
  for (let i = Math.floor(left / 26); i * 26 < left + W; i++) {
    const x = i * 26 + rand(i) * 18;
    const sx = toScreen(view, x);
    const sy = pathY(view, x) + 34 + rand(i + 2) * 70;
    const sway = Math.sin(time * 1.8 + x * 0.02) * 4;
    const size = 12 + rand(i + 8) * 16;
    ctx.strokeStyle = css(mix(near, light.low, 0.3));
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (const lean of [-6, 0, 6]) {
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + lean * 0.4, sy - size * 0.6, sx + lean + sway, sy - size);
    }
    ctx.stroke();
    if (rand(i + 90) > 0.74) {
      ctx.fillStyle = css(mix(blooms[i % 3 < 0 ? 0 : i % 3]!, near, 0.12));
      ctx.beginPath();
      ctx.arc(sx + sway, sy - size - 2, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // The route: someone left flags here. Each goes up as the traveller gets close.
  for (const flag of FLAGS) {
    const up = smooth(flag - 420, flag - 230, cam);
    if (up === 0) continue;
    const x = toScreen(view, flag);
    const y = pathY(view, flag) + 6;
    const height = 168 * up;
    ctx.strokeStyle = css(tokens("art-ink"));
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - height);
    ctx.stroke();
    ctx.fillStyle = css(tokens("art-clay"));
    ctx.beginPath();
    ctx.moveTo(x + 3, y - height);
    for (let i = 1; i <= 8; i++) {
      ctx.lineTo(
        x + 3 + i * 10 * up,
        y - height + i * 2.4 + Math.sin(time * 5 - i * 0.7) * i * 0.7,
      );
    }
    for (let i = 8; i >= 0; i--) {
      ctx.lineTo(
        x + 3 + i * 10 * up,
        y - height + 50 - i * 2.4 + Math.sin(time * 5 - i * 0.7) * i * 0.7,
      );
    }
    ctx.fill();
    ctx.fillStyle = css(tokens("premium"));
    ctx.beginPath();
    ctx.arc(x, y - height, 7, 0, Math.PI * 2);
    ctx.fill();
  }
};

/** Big dark leaves close to the eye. They pass fastest, which gives the world its depth. */
export const drawForeground = (view: View) => {
  const { ctx, W, H, cam, light, tokens, time } = view;
  const depth = 1.55;
  const gap = 760;
  const shift = cam * depth;
  const sink = smooth(4300, 5100, cam) * 320;
  ctx.fillStyle = css(mix(light.near, tokens("art-ink"), 0.72));
  for (let i = Math.floor((shift - 300) / gap); i * gap < shift + W + 300; i++) {
    const x = i * gap + rand(i + 12) * 260 + 60 - shift;
    const size = 0.7 + rand(i + 3) * 0.45;
    for (let leaf = 0; leaf < 7; leaf++) {
      const angle = -Math.PI / 2 + (leaf - 3) * 0.36 + Math.sin(time * 1.1 + leaf + i) * 0.03;
      const length = (150 + 60 * rand(i * 7 + leaf)) * size * (1 - Math.abs(leaf - 3) * 0.09);
      ctx.save();
      ctx.translate(x, H + 26 + sink);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(length * 0.5, -26 * size, length, 0);
      ctx.quadraticCurveTo(length * 0.5, 26 * size, 0, 0);
      ctx.fill();
      ctx.restore();
    }
  }
};

export const drawRain = (view: View, storm: number) => {
  if (storm < 0.02) return;
  const { ctx, W, H, time, tokens } = view;
  ctx.strokeStyle = css(tokens("world-storm-low"), 0.4 * storm);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 110; i++) {
    const speed = 900 + rand(i) * 500;
    const y = ((rand(i + 40) * H + time * speed) % (H + 80)) - 40;
    const x = (((rand(i + 80) * W - time * speed * 0.35) % W) + W) % W;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 11, y + 32);
  }
  ctx.stroke();
};

/** Colour of something standing in this light, so characters belong to the scene. */
export const lit = (view: View, colour: Rgb, amount = 0.16) =>
  css(mix(colour, view.light.near, clamp(amount)));
