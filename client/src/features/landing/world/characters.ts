import { css, type Rgb } from "./palette";

type Paint = (token: string) => string;

const line = (
  ctx: CanvasRenderingContext2D,
  colour: string,
  width: number,
  ...points: number[]
) => {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i]!, points[i + 1]!);
  ctx.stroke();
};

const leg = (ctx: CanvasRenderingContext2D, swing: number, trouser: string, boot: string) => {
  const bend = Math.max(0, -swing) * 0.9 + 0.08;
  const kneeX = Math.sin(swing) * 31;
  const kneeY = -62 + Math.cos(swing) * 31;
  const footX = kneeX + Math.sin(swing - bend) * 30;
  const footY = kneeY + Math.cos(swing - bend) * 30;
  line(ctx, trouser, 12, 0, -62, kneeX, kneeY, footX, footY);
  line(ctx, boot, 11, footX, footY, footX + 8, footY + 1);
};

export interface Pose {
  x: number;
  y: number;
  scale: number;
  /** Units walked: the legs move only when the reader scrolls. */
  stride: number;
  time: number;
  wind: number;
  /** 0 to 1: how much the lantern glows. */
  lantern: number;
  alpha?: number;
}

/** The traveller, about 160 units tall, facing right. The origin is between the feet. */
export const drawTraveller = (
  ctx: CanvasRenderingContext2D,
  pose: Pose,
  paint: Paint,
  glow: Rgb,
) => {
  const phase = pose.stride / 26;
  const swing = Math.sin(phase) * 0.55;
  ctx.save();
  ctx.globalAlpha = pose.alpha ?? 1;
  ctx.translate(pose.x, pose.y - Math.abs(Math.cos(phase)) * 3);
  ctx.scale(pose.scale, pose.scale);
  ctx.rotate(pose.wind * 0.1);

  leg(ctx, -swing, paint("art-ink"), paint("art-clay-deep"));
  // Pack, with a rolled map on top
  ctx.fillStyle = paint("premium");
  ctx.beginPath();
  ctx.roundRect(-41, -116, 30, 52, 9);
  ctx.fill();
  line(ctx, paint("art-clay-deep"), 3, -41, -92, -12, -92);
  line(ctx, paint("art-sand"), 13, -44, -121, -8, -121);
  line(ctx, paint("art-clay"), 3, -28, -127, -28, -115);
  leg(ctx, swing, paint("art-ink"), paint("art-clay-deep"));

  // Coat
  ctx.fillStyle = paint("art-clay");
  ctx.beginPath();
  ctx.moveTo(-12, -116);
  ctx.quadraticCurveTo(2, -124, 15, -115);
  ctx.lineTo(20, -50 + swing * 5);
  ctx.quadraticCurveTo(0, -43, -23, -49 - swing * 6);
  ctx.fill();
  line(ctx, paint("art-clay-deep"), 2.5, 7, -112, 9, -50);
  line(ctx, paint("art-ink"), 4, -18, -76, 18, -76);

  // Staff and the arm that holds it
  const reach = 36 + swing * 10;
  line(ctx, paint("art-sand"), 5, reach + 4, -148, reach - 6 - swing * 6, 0);
  if (pose.lantern > 0.01) {
    const halo = ctx.createRadialGradient(reach + 15, -128, 2, reach + 15, -128, 120);
    halo.addColorStop(0, css(glow, 0.75 * pose.lantern));
    halo.addColorStop(1, css(glow, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(reach - 110, -250, 250, 250);
  }
  line(ctx, paint("art-ink"), 2.5, reach + 4, -147, reach + 15, -144, reach + 15, -138);
  ctx.fillStyle = paint("premium");
  ctx.beginPath();
  ctx.roundRect(reach + 8, -138, 14, 19, 4);
  ctx.fill();
  line(ctx, paint("art-clay"), 11, 8, -107, 21, -88, reach - 1, -95);
  ctx.fillStyle = paint("art-skin");
  ctx.beginPath();
  ctx.arc(reach, -96, 6, 0, Math.PI * 2);
  ctx.fill();

  // Scarf
  const length = 46 + pose.wind * 46;
  ctx.strokeStyle = paint("art-snow");
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(8, -118);
  for (let i = 0; i <= 8; i++) {
    const along = i / 8;
    const wave = Math.sin(pose.time * (4 + pose.wind * 5) - i * 0.8) * 9 * along;
    ctx.lineTo(-4 - along * length, -118 + wave + along * (16 - pose.wind * 20));
  }
  ctx.stroke();

  // Head and hat
  ctx.fillStyle = paint("art-skin");
  ctx.beginPath();
  ctx.arc(5, -135, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = paint("art-ink");
  ctx.beginPath();
  ctx.ellipse(5, -143, 29, 5.5, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-11, -144);
  ctx.quadraticCurveTo(-9, -168, 5, -164);
  ctx.quadraticCurveTo(20, -168, 21, -145);
  ctx.fill();
  line(ctx, paint("art-clay"), 4, -10, -148, 20, -149);
  ctx.restore();
};

/** The fox that comes along. */
export const drawFox = (ctx: CanvasRenderingContext2D, pose: Pose, paint: Paint) => {
  const phase = pose.stride / 15;
  const bob = Math.sin(phase * 2) * 2;
  ctx.save();
  ctx.globalAlpha = pose.alpha ?? 1;
  ctx.translate(pose.x, pose.y + bob * 0.5);
  ctx.scale(pose.scale, pose.scale);
  const fur = paint("art-fox");
  [-21, 17].forEach((x, pair) => {
    for (const side of [0, Math.PI]) {
      const step = Math.sin(phase + side + pair) * 9;
      line(ctx, side ? fur : paint("art-ink"), 6, x, -24, x + step, -2);
    }
  });
  // Tail
  const wag = Math.sin(pose.time * 2.4) * 6;
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.moveTo(-24, -32);
  ctx.bezierCurveTo(-48, -26, -72, -44 + wag, -78, -64 + wag);
  ctx.bezierCurveTo(-58, -66 + wag, -38, -56, -22, -40);
  ctx.fill();
  ctx.fillStyle = paint("art-snow");
  ctx.beginPath();
  ctx.moveTo(-78, -64 + wag);
  ctx.quadraticCurveTo(-72, -50 + wag, -62, -47 + wag);
  ctx.quadraticCurveTo(-63, -58 + wag, -78, -64 + wag);
  ctx.fill();
  // Body, chest, head
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.ellipse(-2, -33, 30, 13, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(14, -42);
  ctx.lineTo(24, -62);
  ctx.lineTo(25, -76);
  ctx.lineTo(34, -66);
  ctx.lineTo(42, -75);
  ctx.lineTo(44, -60);
  ctx.lineTo(61, -50);
  ctx.quadraticCurveTo(50, -42, 36, -43);
  ctx.lineTo(26, -26);
  ctx.fill();
  ctx.fillStyle = paint("art-snow");
  ctx.beginPath();
  ctx.moveTo(61, -50);
  ctx.quadraticCurveTo(50, -42, 36, -43);
  ctx.lineTo(27, -27);
  ctx.quadraticCurveTo(24, -42, 42, -51);
  ctx.fill();
  ctx.fillStyle = paint("art-ink");
  ctx.beginPath();
  ctx.arc(42, -56, 2.2, 0, Math.PI * 2);
  ctx.arc(60, -50, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};
