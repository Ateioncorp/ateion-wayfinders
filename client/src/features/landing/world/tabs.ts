import { rand } from "./math";
import { css, type Tokens } from "./palette";

export const TAB_COUNT = 20;
const WIDTH = 168;
const HEIGHT = 118;
/** What a search gives you, in the order the tabs are drawn. The drawing under it follows `i % 4`. */
const TITLES = [
  "Autoplay in 3, 2, 1", "Sign up to read", "Top 10 (number 7!)", "Sponsored",
  "Part 1 of 37", "Enter card details", "You won't believe", "Page 4 of 212",
  "Skip ad in 30", "Start free trial", "The ONLY guide", "Sponsored",
  "Watch this next", "Accept all cookies", "Copied from tab 3", "Last updated 2009",
  "Unmute to continue", "Members only", "This one trick", "Sponsored",
] as const; // prettier-ignore

interface Tab {
  x: number;
  y: number;
  vx: number;
  vy: number;
  turn: number;
  size: number;
  closed: boolean;
}
interface Scrap {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  token: string;
}
interface Point {
  x: number;
  y: number;
}

/** Twenty browser tabs in the wind. The pointer pushes them; a click closes one. */
export class TabStorm {
  private tabs: Tab[] = Array.from({ length: TAB_COUNT }, (_, i) => ({
    x: NaN, y: 0, vx: 0, vy: 0, turn: 0, size: 0.78 + rand(i + 1) * 0.5, closed: false,
  })).sort((a, b) => a.size - b.size); // prettier-ignore
  private scraps: Scrap[] = [];

  get open() {
    return this.tabs.filter((tab) => !tab.closed).length;
  }

  /** Where tab `i` would be without the pointer. They circle to the right of, or below, the text. */
  private target(i: number, W: number, H: number, time: number, storm: number, leaving: boolean) {
    const wide = W > 900;
    const around = i * 2.399 + time * (0.16 + 0.12 * rand(i + 5));
    const out = 0.25 + 0.75 * Math.sqrt(rand(i + 60));
    const x = W * (wide ? 0.77 : 0.5) + Math.cos(around) * W * (wide ? 0.21 : 0.46) * out;
    const y = H * (wide ? 0.43 : 0.75) + Math.sin(around * 1.12) * H * (wide ? 0.35 : 0.16) * out;
    const away = (1 - storm) * (W * 1.1 + 200) * (leaving ? -1 : 1);
    return { x: x + away * (0.8 + rand(i) * 0.5), y: y - (1 - storm) * 160 * rand(i + 2) };
  }

  update(
    dt: number,
    W: number,
    H: number,
    time: number,
    storm: number,
    leaving: boolean,
    pointer: Point | null,
  ) {
    this.tabs.forEach((tab, i) => {
      const target = this.target(i, W, H, time, storm, leaving);
      if (Number.isNaN(tab.x) || dt === 0) {
        Object.assign(tab, target, { vx: 0, vy: 0, turn: (rand(i + 9) - 0.5) * 0.7 });
        return;
      }
      let ax = (target.x - tab.x) * 14;
      let ay = (target.y - tab.y) * 14;
      if (pointer) {
        const dx = tab.x - pointer.x;
        const dy = tab.y - pointer.y;
        const distance = Math.hypot(dx, dy) || 1;
        const reach = 230;
        if (distance < reach) {
          const push = (1 - distance / reach) * 9000;
          ax += (dx / distance) * push;
          ay += (dy / distance) * push;
        }
      }
      const drag = Math.exp(-4.2 * dt);
      tab.vx = (tab.vx + ax * dt) * drag;
      tab.vy = (tab.vy + ay * dt) * drag;
      tab.x += tab.vx * dt;
      tab.y += tab.vy * dt;
      const lean = (rand(i + 9) - 0.5) * 0.7 + Math.sin(time * 1.3 + i) * 0.1 + tab.vx * 0.0006;
      tab.turn += (lean - tab.turn) * Math.min(1, dt * 6);
    });
    this.scraps = this.scraps.filter((scrap) => (scrap.life -= dt) > 0);
    for (const scrap of this.scraps) {
      scrap.vy += 700 * dt;
      scrap.x += scrap.vx * dt;
      scrap.y += scrap.vy * dt;
    }
  }

  /** Closes the front tab under the point. Returns whether there was one. */
  closeAt(point: Point) {
    for (let i = this.tabs.length - 1; i >= 0; i--) {
      const tab = this.tabs[i]!;
      const dx = Math.abs(tab.x - point.x);
      const dy = Math.abs(tab.y - point.y);
      // A little larger than the drawing: they move, and fingers are wide.
      if (tab.closed || dx > WIDTH * tab.size * 0.6 || dy > HEIGHT * tab.size * 0.65) continue;
      this.close(tab);
      return true;
    }
    return false;
  }

  closeAll() {
    this.tabs.filter((tab) => !tab.closed).forEach((tab) => this.close(tab));
  }

  reopen() {
    this.tabs.forEach((tab) => (tab.closed = false));
  }

  private close(tab: Tab) {
    tab.closed = true;
    for (let n = 0; n < 9; n++) {
      const angle = (n / 9) * Math.PI * 2;
      this.scraps.push({
        x: tab.x,
        y: tab.y,
        vx: Math.cos(angle) * 260 + tab.vx * 0.3,
        vy: Math.sin(angle) * 260 - 160,
        life: 0.7,
        token: ["card", "art-clay", "premium"][n % 3]!,
      });
    }
  }

  draw(ctx: CanvasRenderingContext2D, tokens: Tokens, font: string) {
    const ink = css(tokens("art-ink"));
    const paper = css(tokens("card"));
    const grey = css(tokens("world-storm-low"));
    const x = -WIDTH / 2;
    const y = -HEIGHT / 2;
    const box = (left: number, top: number, w: number, h: number, round: number | number[] = 2) => {
      ctx.beginPath();
      ctx.roundRect(left, top, w, h, round);
      ctx.fill();
    };
    this.tabs.forEach((tab, i) => {
      if (tab.closed || Number.isNaN(tab.x)) return;
      ctx.save();
      ctx.translate(tab.x, tab.y);
      ctx.rotate(tab.turn);
      ctx.scale(tab.size, tab.size);
      ctx.fillStyle = css(tokens("art-ink"), 0.28);
      box(x + 6, y + 10, WIDTH, HEIGHT, 9);
      ctx.fillStyle = paper;
      box(x, y, WIDTH, HEIGHT, 9);
      ctx.fillStyle = css(tokens(["art-clay", "premium", "art-sage", "world-day-top"][i % 4]!));
      box(x, y, WIDTH, 26, [9, 9, 0, 0]);
      ctx.fillStyle = ink;
      ctx.font = `700 13px ${font}`;
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillText(TITLES[i % TITLES.length]!, x + 10, y + 14, WIDTH - 36);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x + WIDTH - 18, y + 9);
      ctx.lineTo(x + WIDTH - 9, y + 18);
      ctx.moveTo(x + WIDTH - 9, y + 9);
      ctx.lineTo(x + WIDTH - 18, y + 18);
      ctx.stroke();
      ctx.fillStyle = grey;
      const kind = i % 4;
      if (kind === 0) {
        ctx.fillStyle = css(tokens("world-storm-top"));
        box(x + 12, y + 36, WIDTH - 24, 70, 4);
        ctx.fillStyle = paper;
        ctx.beginPath();
        ctx.moveTo(-9, y + 57);
        ctx.lineTo(14, y + 71);
        ctx.lineTo(-9, y + 85);
        ctx.fill();
      } else if (kind === 1) {
        box(x + 14, y + 40, WIDTH - 28, 7);
        box(x + 14, y + 54, WIDTH - 60, 7);
        ctx.fillStyle = css(tokens("art-clay-deep"));
        box(x + 28, y + 74, WIDTH - 56, 26, 6);
      } else if (kind === 2) {
        box(x + 14, y + 38, 54, 64, 3);
        for (let row = 0; row < 5; row++) box(x + 78, y + 39 + row * 13, 74 - row * 9, 7);
      } else {
        for (let row = 0; row < 6; row++)
          box(x + 14, y + 37 + row * 12, WIDTH - 28 - ((row * 37) % 55), 6);
      }
      ctx.restore();
    });
    for (const scrap of this.scraps) {
      ctx.fillStyle = css(tokens(scrap.token), Math.min(1, scrap.life * 2.5));
      ctx.fillRect(scrap.x - 6, scrap.y - 4, 12, 8);
    }
  }
}
