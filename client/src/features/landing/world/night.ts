import { clamp, rand, smooth } from "./math";
import { css, mix, type Tokens } from "./palette";

interface Point {
  x: number;
  y: number;
}
export const MAX_OWN_STARS = 24;

/** A compass drawn in stars, in a unit square around (0, 0). */
const COMPASS: Point[] = Array.from({ length: 8 }, (_, i) => {
  const angle = (i * Math.PI) / 4 - Math.PI / 2;
  const radius = i % 2 ? 0.34 : 1;
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
});

const star = (ctx: CanvasRenderingContext2D, { x, y }: Point, size: number) => {
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const tip = { x: x + Math.cos(a) * size, y: y + Math.sin(a) * size };
    if (i === 0) ctx.moveTo(tip.x, tip.y);
    const b = a + Math.PI / 2;
    ctx.quadraticCurveTo(x, y, x + Math.cos(b) * size, y + Math.sin(b) * size);
  }
  ctx.fill();
};

export interface NightView {
  ctx: CanvasRenderingContext2D;
  W: number;
  H: number;
  time: number;
  /** 0 to 1: how far the compass is drawn. */
  arrived: number;
  pointer: Point | null;
  /** Stars the reader added, as shares of the width and height. */
  own: readonly Point[];
  tokens: Tokens;
}

/** Always drawn for the full screen; through the arch we see a part of this same sky. */
export const drawNight = ({ ctx, W, H, time, arrived, pointer, own, tokens }: NightView) => {
  const top = tokens("art-night-top");
  const gold = tokens("premium");
  const snow = tokens("art-snow");
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, css(top));
  sky.addColorStop(0.65, css(mix(top, tokens("art-night-low"), 0.62)));
  sky.addColorStop(1, css(mix(tokens("art-night-low"), tokens("world-dusk-mid"), 0.35)));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // The milky way: soft light along a diagonal
  for (let i = 0; i < 9; i++) {
    const x = W * (0.05 + i * 0.12);
    const y = H * (0.62 - i * 0.062);
    const size = 240 + 90 * rand(i);
    const cloud = ctx.createRadialGradient(x, y, 0, x, y, size);
    cloud.addColorStop(0, css(mix(tokens("art-night-low"), tokens("world-dusk-mid"), 0.4), 0.26));
    cloud.addColorStop(1, css(tokens("art-night-low"), 0));
    ctx.fillStyle = cloud;
    ctx.fillRect(x - size, y - size, size * 2, size * 2);
  }
  for (let i = 0; i < 230; i++) {
    const twinkle = 0.5 + 0.5 * Math.sin(time * (0.7 + rand(i) * 1.6) + i);
    ctx.fillStyle = css(i % 6 ? snow : gold, 0.3 + 0.6 * twinkle * rand(i + 400));
    ctx.beginPath();
    ctx.arc(
      rand(i + 100) * W,
      rand(i + 200) ** 1.15 * H * 0.9,
      0.9 + rand(i + 300) * 2,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }

  // Now and then, a shooting star
  const moment = (time % 7) / 0.9;
  if (moment < 1) {
    const start = { x: W * (0.35 + 0.5 * rand(Math.floor(time / 7))), y: H * 0.08 };
    const x = start.x - moment * 420;
    const y = start.y + moment * 190;
    const tail = ctx.createLinearGradient(x, y, x + 150, y - 68);
    tail.addColorStop(0, css(snow, 1 - moment));
    tail.addColorStop(1, css(snow, 0));
    ctx.strokeStyle = tail;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 150, y - 68);
    ctx.stroke();
  }

  const wide = W > 900;
  const centre = { x: W * (wide ? 0.72 : 0.5), y: H * (wide ? 0.4 : 0.67) };
  const radius = Math.min(W * (wide ? 0.2 : 0.28), H * 0.28);
  const compass = COMPASS.map(({ x, y }) => ({
    x: centre.x + x * radius,
    y: centre.y + y * radius,
  }));
  const line = (a: Point, b: Point, part: number, alpha: number) => {
    if (part <= 0) return;
    ctx.strokeStyle = css(gold, alpha);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(a.x + (b.x - a.x) * part, a.y + (b.y - a.y) * part);
    ctx.stroke();
  };
  const bright = (point: Point, size: number, shown: number) => {
    if (shown <= 0) return;
    const halo = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, size * 2.6);
    halo.addColorStop(0, css(gold, 0.45 * shown));
    halo.addColorStop(1, css(gold, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(point.x - size * 3, point.y - size * 3, size * 6, size * 6);
    ctx.fillStyle = css(mix(gold, snow, 0.3));
    star(ctx, point, size * shown * (1 + 0.1 * Math.sin(time * 2 + point.x)));
  };
  compass.forEach((point, i) => {
    const part = clamp(arrived * 9 - i);
    line(point, compass[(i + 1) % 8]!, part, 0.75);
    if (i % 2 === 0) line(point, centre, smooth(0.75, 1, arrived), 0.28);
    bright(point, i % 2 ? 11 : 20, clamp(arrived * 9 - i + 0.6));
  });

  const placed = own.map(({ x, y }) => ({ x: x * W, y: y * H }));
  const all = [...compass, ...placed];
  placed.forEach((point, i) => {
    line(i === 0 ? nearest(compass, point, 1)[0]! : placed[i - 1]!, point, 1, 0.8);
    bright(point, 17, 1);
  });
  if (pointer && arrived > 0.9) {
    for (const near of nearest(all, pointer, 3)) {
      line(
        pointer,
        near,
        1,
        0.5 * clamp(1 - Math.hypot(near.x - pointer.x, near.y - pointer.y) / 420),
      );
    }
    bright(pointer, 9, 0.8);
  }
};

const nearest = (points: Point[], to: Point, count: number) =>
  [...points]
    .sort((a, b) => Math.hypot(a.x - to.x, a.y - to.y) - Math.hypot(b.x - to.x, b.y - to.y))
    .slice(0, count);

/** The hill the traveller watches from. It rises into view at the end. */
export const nightHillY = (W: number, H: number, x: number, arrived: number) =>
  H * (0.9 + 0.3 * (1 - arrived)) -
  46 * Math.sin((x / W) * Math.PI * 0.9 + 0.5) +
  8 * Math.sin(x * 0.011);
