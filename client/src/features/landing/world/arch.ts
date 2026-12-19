type Paint = (token: string) => string;

/** The same arch as ArchScene, with its origin at the middle of the base. Opening: 272 x 428. */
export const OPENING = { width: 272, height: 428, middle: -226 } as const;

export const traceOpening = (ctx: CanvasRenderingContext2D) => {
  ctx.beginPath();
  ctx.moveTo(-136, -12);
  ctx.lineTo(-136, -304);
  ctx.arc(0, -304, 136, Math.PI, 0);
  ctx.lineTo(136, -12);
  ctx.closePath();
};

const ring = (ctx: CanvasRenderingContext2D, outer: number, inner: number, fill: string) => {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(0, -304, outer, Math.PI, 0);
  ctx.arc(0, -304, inner, 0, Math.PI, true);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
};
const block = (
  ctx: CanvasRenderingContext2D,
  fill: string,
  x: number,
  y: number,
  w: number,
  h: number,
) => {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x, y, w, h);
};

export const drawArch = (ctx: CanvasRenderingContext2D, paint: Paint) => {
  const sand = paint("art-sand");
  const clay = paint("art-clay");
  ctx.strokeStyle = paint("art-ink");
  ctx.lineWidth = 2;
  ctx.lineJoin = "round";
  ring(ctx, 172, 136, sand);
  ring(ctx, 164, 148, clay);
  for (const angle of [-67, -45, -23, 23, 45, 67]) {
    const a = ((angle - 90) * Math.PI) / 180;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 148, -304 + Math.sin(a) * 148);
    ctx.lineTo(Math.cos(a) * 164, -304 + Math.sin(a) * 164);
    ctx.stroke();
  }
  for (const side of [-1, 1]) {
    const at = (x: number, w: number) => (side === 1 ? x : -x - w);
    block(ctx, sand, at(136, 36), -292, 36, 264);
    block(ctx, clay, at(145, 18), -284, 18, 248);
    block(ctx, sand, at(128, 52), -310, 52, 11);
    block(ctx, clay, at(133, 42), -299, 42, 8);
    block(ctx, sand, at(130, 48), -30, 48, 18);
  }
  for (const [fill, top, half, low, inset] of [
    [sand, -490, 22, -436, 15],
    [clay, -484, 14, -442, 9],
  ] as const) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(-half, top);
    ctx.lineTo(half, top);
    ctx.lineTo(inset, low);
    ctx.lineTo(-inset, low);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  block(ctx, clay, -196, -13, 392, 22);
};

/** The name of the place, hanging in the opening. `swing` is in radians. */
export const drawSign = (
  ctx: CanvasRenderingContext2D,
  paint: Paint,
  font: string,
  swing: number,
) => {
  ctx.save();
  ctx.translate(0, -438);
  ctx.rotate(swing);
  ctx.strokeStyle = paint("premium");
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-30, 0);
  ctx.lineTo(-72, 52);
  ctx.moveTo(30, 0);
  ctx.lineTo(72, 52);
  ctx.stroke();
  ctx.fillStyle = paint("art-clay-deep");
  ctx.beginPath();
  ctx.roundRect(-100, 50, 200, 50, 7);
  ctx.fill();
  ctx.strokeStyle = paint("premium");
  ctx.beginPath();
  ctx.roundRect(-94, 56, 188, 38, 4);
  ctx.stroke();
  ctx.fillStyle = paint("art-snow");
  ctx.font = `30px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("Wayfinders", 0, 77, 176);
  ctx.restore();
};
