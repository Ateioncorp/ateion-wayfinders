import { OPENING, drawArch, drawSign, traceOpening } from "./arch";
import { drawFox, drawTraveller } from "./characters";
import { drawAir, drawForeground, drawGround, drawHills, drawLake, drawMist, drawMountains, drawRain, drawSky, lit, pathY, toScreen, type View } from "./land"; // prettier-ignore
import { lerp, smooth } from "./math";
import { MAX_OWN_STARS, drawNight, nightHillY } from "./night";
import { css, lightOf, mix, mixLight, type Tokens } from "./palette";
import { TabStorm } from "./tabs";
import { JOURNEY, enteringAt, moodAt, nightAt, stormAt, walked, zoomAt } from "./timeline";

interface Point {
  x: number;
  y: number;
}
const ARCH_SCALE = 1.3;
/** From here the travellers are drawn between the night and the columns, not on the open land. */
const AT_ARCH = 0.7;

/**
 * The whole story on one canvas. `render` draws one moment; it depends only on its arguments, the
 * closed tabs and the reader's stars, so scrolling back simply plays the story backwards.
 */
export class World {
  readonly storm = new TabStorm();
  private own: Point[] = [];
  private scale = 1;
  private size = { w: 0, h: 0 };

  constructor(
    private readonly ctx: CanvasRenderingContext2D,
    private readonly tokens: Tokens,
    /** CSS font families. */
    private readonly fonts: { display: string; text: string },
  ) {}

  /** CSS pixels to world units. */
  toWorld = ({ x, y }: Point): Point => ({ x: x / this.scale, y: y / this.scale });

  get ownStars() {
    return this.own.length;
  }

  addStar({ x, y }: Point) {
    if (this.own.length >= MAX_OWN_STARS) return false;
    this.own.push({ x: x / this.size.w, y: y / this.size.h });
    return true;
  }

  /** `w` and `h` in CSS pixels, `ratio` device pixels per CSS pixel, `pointer` in CSS pixels. */
  render(
    w: number,
    h: number,
    ratio: number,
    p: number,
    time: number,
    dt: number,
    pointer: Point | null,
  ) {
    // The browser can report no size for a moment, for example while styles load.
    if (w <= 0 || h <= 0) return;
    const { ctx, tokens } = this;
    this.size = { w, h };
    this.scale = Math.min(h, w * 1.3) / 900;
    const unit = this.scale * ratio;
    const W = w / this.scale;
    const H = h / this.scale;
    const at = pointer && this.toWorld(pointer);
    const { from, to, t } = moodAt(p);
    const light = mixLight(lightOf(tokens, from), lightOf(tokens, to), t);
    const cam = walked(p);
    const view: View = {
      ctx,
      W,
      H,
      cam,
      stand: W * (W > 900 ? 0.4 : 0.36),
      time,
      p,
      light,
      tokens,
    };

    const zoom = zoomAt(p);
    const archX = W * (W > 900 ? 0.62 : 0.6) + JOURNEY - cam;
    const archY = pathY(view, cam + archX - view.stand) + 8;
    const middle = { x: archX, y: archY + OPENING.middle * ARCH_SCALE };
    // Large enough at the end for the opening to cover the screen.
    const cover = 3 * Math.max(W / (OPENING.width * ARCH_SCALE), H / (OPENING.height * ARCH_SCALE));
    const growth = Math.exp(zoom * zoom * Math.log(cover));
    const camera = () => {
      const pull = smooth(0, 0.7, zoom);
      ctx.setTransform(unit, 0, 0, unit, 0, 0);
      ctx.translate(lerp(middle.x, W / 2, pull), lerp(middle.y, H / 2, pull));
      ctx.scale(growth, growth);
      ctx.translate(-middle.x, -middle.y);
    };

    if (zoom < 1) {
      camera();
      this.drawLand(view, at, dt, archX, archY);
    }
    if (p > 0.6) {
      ctx.save();
      if (zoom < 1) {
        ctx.translate(archX, archY);
        ctx.scale(ARCH_SCALE, ARCH_SCALE);
        traceOpening(ctx);
        ctx.clip();
      }
      ctx.setTransform(unit, 0, 0, unit, 0, 0);
      const arrived = nightAt(p);
      drawNight({ ctx, W, H, time, arrived, pointer: at, own: this.own, tokens });
      if (zoom >= 0.6) this.drawNightHill(W, H, time, smooth(0.9, 1, p));
      ctx.restore();
      if (zoom < 1) {
        this.drawEntering(view, archX, archY);
        ctx.save();
        ctx.translate(archX, archY);
        ctx.scale(ARCH_SCALE, ARCH_SCALE);
        const paint = (token: string) => lit(view, tokens(token), 0.1);
        drawArch(ctx, paint);
        drawSign(ctx, paint, this.fonts.display, Math.sin(time * 1.3) * 0.035);
        ctx.restore();
        drawForeground(view);
      }
    }
  }

  private drawLand(view: View, pointer: Point | null, dt: number, archX: number, archY: number) {
    const { ctx, tokens, light, cam, p, time, W, H } = view;
    drawSky(view);
    drawMountains(view, 0.03, 0.72, 300, 0.55);
    drawMist(view, 0.66, 0.7);
    drawMountains(view, 0.08, 0.78, 215, 0.2);
    this.drawBeacon(view);
    drawMist(view, 0.72, 0.5);
    drawLake(view, 0.735);
    drawHills(view, 0.22, 0.785, 34, 0.5);
    drawHills(view, 0.45, 0.815, 30, 0.6);
    drawMist(view, 0.8, 0.22);
    drawGround(view);

    const storm = stormAt(p);
    if (p > 0.6) {
      // Light from the night side falls through the arch
      const glow = ctx.createRadialGradient(archX, archY - 260, 60, archX, archY - 260, 620);
      glow.addColorStop(0, css(mix(light.low, tokens("art-snow"), 0.5), 0.5));
      glow.addColorStop(1, css(light.low, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(archX - 620, archY - 880, 1240, 1240);
    }
    if (p <= AT_ARCH) {
      const wind = storm;
      const pose = {
        x: view.stand,
        y: pathY(view, cam) + 8,
        scale: 1.12,
        stride: cam,
        time,
        wind,
        lantern: smooth(0.68, 0.77, p),
      };
      const paint = (token: string) => lit(view, tokens(token));
      const foxX = cam - 128;
      drawFox(
        ctx,
        { ...pose, x: toScreen(view, foxX), y: pathY(view, foxX) + 9, scale: 1.05 },
        paint,
      );
      drawTraveller(ctx, pose, paint, tokens("premium"));
    }
    if (p <= 0.6) drawForeground(view);
    drawAir(view);
    drawRain(view, storm);
    this.storm.update(dt, W, H, time, storm, p > 0.44, storm > 0.3 ? pointer : null);
    if (storm > 0.001) this.storm.draw(ctx, tokens, this.fonts.text);
  }

  /** The arch, far away on a peak from the first frame: the place they are walking to. */
  private drawBeacon(view: View) {
    const { ctx, p, W, H, tokens, light } = view;
    const seen = 1 - smooth(0.27, 0.34, p);
    if (seen <= 0) return;
    const x = W * (0.74 - 0.05 * p);
    const y = H * 0.63;
    ctx.save();
    ctx.globalAlpha = seen;
    ctx.fillStyle = css(mix(light.far, light.low, 0.3));
    ctx.beginPath();
    ctx.moveTo(x - 330, H * 0.8);
    ctx.lineTo(x - 120, y + 34);
    ctx.lineTo(x - 78, y);
    ctx.lineTo(x + 78, y);
    ctx.lineTo(x + 140, y + 44);
    ctx.lineTo(x + 340, H * 0.8);
    ctx.fill();
    ctx.translate(x, y);
    ctx.scale(0.36, 0.36);
    drawArch(ctx, (token) => css(mix(tokens(token), light.near, 0.18)));
    ctx.restore();
  }

  /** The last steps: into the opening, in front of the night and behind the columns. */
  private drawEntering(view: View, archX: number, archY: number) {
    const { ctx, cam, p, time, tokens } = view;
    if (p <= AT_ARCH) return;
    const going = enteringAt(p);
    const stride = cam + going * (archX - view.stand);
    const pose = {
      scale: 1.12 - 0.12 * going,
      stride,
      time,
      wind: 0,
      lantern: smooth(0.68, 0.77, p),
      alpha: 1 - smooth(0.86, 0.895, p),
    };
    const paint = (token: string) => lit(view, tokens(token));
    const x = lerp(view.stand, archX, going);
    const feet = (screenX: number) =>
      lerp(pathY(view, cam + screenX - view.stand) + 8, archY - 14, going);
    const foxX = x - 128 + 40 * going;
    drawFox(ctx, { ...pose, x: foxX, y: feet(foxX) }, paint);
    drawTraveller(ctx, { ...pose, x, y: feet(x) }, paint, tokens("premium"));
  }

  private drawNightHill(W: number, H: number, time: number, arrived: number) {
    const { ctx, tokens } = this;
    const dark = mix(tokens("art-night-top"), tokens("art-ink"), 0.25);
    ctx.fillStyle = css(dark);
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W + 12; x += 12) ctx.lineTo(x, nightHillY(W, H, x, arrived));
    ctx.lineTo(W, H);
    ctx.fill();
    const x = W * (W > 900 ? 0.46 : 0.3);
    const still = { scale: 0.86, stride: 26 * Math.PI, time, wind: 0.12, lantern: 1 };
    const paint = (token: string) => css(mix(tokens(token), dark, 0.42));
    drawFox(
      ctx,
      { ...still, x: x + 106, y: nightHillY(W, H, x + 106, arrived) + 4, stride: 0 },
      paint,
    );
    drawTraveller(
      ctx,
      { ...still, x, y: nightHillY(W, H, x, arrived) + 4 },
      paint,
      tokens("premium"),
    );
  }
}
