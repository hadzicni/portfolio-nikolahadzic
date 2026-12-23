/**
 * The boot sequence as one canvas over the whole window.
 *
 * It opens on a screen full of code glyphs. A wave runs through them from left
 * to right: some go out, the rest collapse into the hero name at poster size.
 * The name then flies to its place on the page, landing on the very points the
 * hero draws it from, so the hand-over does not show. The poster is drawn finer
 * than the hero; the glyphs that leaves over fade on the way.
 *
 * Everything runs on elapsed time rather than on frames, so it takes equally
 * long on every screen.
 */

import { layoutFor, placeCanvas, randomGlyph, sampleText, type GlyphLayout } from '@/lib/glyph-field';

const FADE_IN = 220;
const WAVE_START = 200;
const WAVE_SPREAD = 480;
const COLLAPSE = 560;
/** When the finished name leaves for its place on the page. */
export const TAKE_OFF = 1550;
const FLIGHT = 700;
/** How much later the last glyph takes off than the first, of the flight. */
const FLIGHT_STAGGER = 0.2;

const SCREEN_GLYPH = 13;
const SCREEN_ALPHA = 0.32;
const MAX_CELLS = 2200;

/** The poster's share of the window width, and its largest zoom on the hero. */
const POSTER_WIDTH = 0.84;
const POSTER_ZOOM = 3;
/** The status bar's height, which the opening screen leaves free. */
const BAR = 37;

type Point = { x: number; y: number; size: number };

type Glyph = {
  glyph: string;
  /** Where it sits on the opening screen. */
  cell: Point;
  /** Its place in the poster-size name, null for one that goes out. */
  poster: Point | null;
  /** Its place in the name on the page. */
  home: Point | null;
  /** Whether the hero has a glyph at that place too, or it fades on the way. */
  stays: boolean;
  /** Where it was when the name took off. */
  from: Point;
  /** 0 at the left edge of the wave, 1 at the right. */
  order: number;
};

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);
const mix = (a: Point, b: Point, t: number): Point => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  size: a.size + (b.size - a.size) * t,
});

export class BootField {
  private glyphs: Glyph[] = [];
  private ctx: CanvasRenderingContext2D;
  private width = 0;
  private height = 0;
  private family = 'monospace';
  private colors = { ink: '#fff', muted: '#888', accent: '#59d483' };
  private tookOffAt: number | null = null;
  /** False when the page is scrolled past the hero: the name fades instead. */
  private lands = true;

  constructor(
    private canvas: HTMLCanvasElement,
    /** The hero name's wrapper, its text and the canvas it draws on. */
    private hero: { wrap: HTMLElement; label: HTMLElement; canvas: HTMLCanvasElement },
  ) {
    this.ctx = canvas.getContext('2d')!;
  }

  /** Measures the page and deals the glyphs out. Call again on a resize. */
  layout() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const root = getComputedStyle(document.documentElement);
    this.family = root.getPropertyValue('--font-mono').trim() || 'monospace';
    this.colors = {
      ink: root.getPropertyValue('--foreground').trim(),
      muted: root.getPropertyValue('--muted-foreground').trim(),
      accent: root.getPropertyValue('--acid').trim(),
    };

    const type = layoutFor(this.hero.label);
    const homes = this.homes(type);
    const name = this.poster(type, homes);

    const cell = Math.max(24, Math.sqrt((this.width * this.height) / MAX_CELLS));
    const cells: Point[] = [];
    for (let y = cell / 2; y < this.height - BAR; y += cell) {
      for (let x = cell / 2; x < this.width; x += cell) cells.push({ x, y, size: SCREEN_GLYPH });
    }

    // The name draws its glyphs evenly from the whole screen. Both sides are
    // sorted from left to right, so columns collapse into letters instead of
    // crossing each other.
    const spare = cells.map((point) => ({ point, key: Math.random() })).sort((a, b) => a.key - b.key);
    const picked = name
      .map((_, i) => spare[i % spare.length].point)
      .sort((a, b) => a.x - b.x || Math.random() - 0.5);
    name.sort((a, b) => a.poster.x - b.poster.x || Math.random() - 0.5);

    this.glyphs = [
      ...spare.slice(name.length).map(({ point }) => this.deal(point)),
      ...name.map((target, i) => this.deal(picked[i], target)),
    ];
  }

  /** Sends the name to the page, from wherever its glyphs are right now. */
  takeOff(elapsed: number) {
    if (this.tookOffAt !== null) return;
    for (const glyph of this.glyphs) glyph.from = this.before(glyph, elapsed).point;
    this.tookOffAt = elapsed;
  }

  /** Draws the sequence at `elapsed` milliseconds. Returns true once landed. */
  draw(elapsed: number) {
    const { ctx } = this;
    const flight = this.tookOffAt === null ? null : clamp((elapsed - this.tookOffAt) / FLIGHT);
    let font = '';

    ctx.clearRect(0, 0, this.width, this.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const glyph of this.glyphs) {
      const now = flight === null ? this.before(glyph, elapsed) : this.during(glyph, elapsed, flight);
      if (now.alpha <= 0.01) continue;
      if (Math.random() < 0.02) glyph.glyph = randomGlyph();

      // Whole sizes only: setting the font is the slow part.
      const next = `400 ${Math.max(4, Math.round(now.point.size))}px ${this.family}`;
      if (next !== font) ctx.font = font = next;
      ctx.globalAlpha = now.alpha;
      ctx.fillStyle = now.color;
      ctx.fillText(glyph.glyph, now.point.x, now.point.y);
    }

    ctx.globalAlpha = 1;
    return flight === 1;
  }

  private deal(cell: Point, target?: { poster: Point; home: Point; stays: boolean }): Glyph {
    const x = (cell.x + (target?.poster ?? cell).x) / 2;
    return {
      glyph: randomGlyph(),
      cell,
      poster: target?.poster ?? null,
      home: target?.home ?? null,
      stays: target?.stays ?? false,
      from: cell,
      order: clamp(x / this.width),
    };
  }

  /** A glyph on the opening screen, or collapsing into the poster. */
  private before(glyph: Glyph, elapsed: number) {
    const t = clamp((elapsed - WAVE_START - glyph.order * WAVE_SPREAD) / COLLAPSE);
    const fadeIn = clamp(elapsed / FADE_IN) * SCREEN_ALPHA;
    const { ink, muted, accent } = this.colors;

    if (!glyph.poster) {
      // Lights up as the wave passes, then goes out.
      const flash = t > 0 ? SCREEN_ALPHA + 0.5 * Math.sin(Math.PI * Math.min(1, t * 2.5)) : fadeIn;
      return { point: glyph.cell, alpha: flash * (1 - clamp(t * 2.5)), color: t > 0 ? accent : muted };
    }

    return {
      point: mix(glyph.cell, glyph.poster, ease(t)),
      alpha: t > 0 ? SCREEN_ALPHA + (1 - SCREEN_ALPHA) * clamp(t * 3) : fadeIn,
      color: t === 0 ? muted : t < 0.94 ? accent : ink,
    };
  }

  /** A glyph on its way to the page. */
  private during(glyph: Glyph, elapsed: number, flight: number) {
    const start = this.before(glyph, elapsed);
    if (!glyph.home) return { ...start, point: glyph.from, alpha: start.alpha * (1 - flight) };
    if (!this.lands) return { point: glyph.from, alpha: 1 - flight, color: this.colors.ink };

    const t = clamp((flight - glyph.order * FLIGHT_STAGGER) / (1 - FLIGHT_STAGGER));
    return {
      point: mix(glyph.from, glyph.home, ease(t)),
      alpha: glyph.stays ? 1 : 1 - ease(t),
      color: this.colors.ink,
    };
  }

  /** The points the hero draws its name from, in window coordinates. */
  private homes(type: GlyphLayout): Point[] {
    const { wrap, label, canvas } = this.hero;
    placeCanvas(canvas, wrap, type.pad);

    // The hero is still waiting to slide in; its resting place is what counts.
    const reveal = wrap.closest('[data-reveal]');
    const transform = reveal ? getComputedStyle(reveal).transform : 'none';
    const lift = transform === 'none' ? 0 : new DOMMatrix(transform).m42;

    const box = canvas.getBoundingClientRect();
    const top = box.top - lift;
    this.lands = top + box.height > 0 && top < this.height;

    const text = label.textContent ?? '';
    return sampleText(text, type, canvas.clientWidth, canvas.clientHeight).map(([x, y]) => ({
      x: box.left + x,
      y: top + y,
      size: type.glyphSize,
    }));
  }

  /**
   * The name blown up to fill the window's width, each point paired with its
   * place on the page.
   */
  private poster(type: GlyphLayout, homes: Point[]) {
    if (!homes.length) return [];

    const small = extent(homes);
    const zoom = Math.min(POSTER_ZOOM, (this.width * POSTER_WIDTH) / small.width);
    const fontSize = type.fontSize * zoom;
    const step = Math.max(3, Math.round(fontSize / 26));
    const size = Math.max(5, Math.round(step * 1.6));

    const layout = { ...type, fontSize, letterSpacing: type.letterSpacing * zoom, step, pad: 0 };
    const points = sampleText(
      this.hero.label.textContent ?? '',
      layout,
      // A little room to spare, or the text would be set smaller to fit.
      Math.ceil(small.width * zoom * 1.05),
      Math.ceil(fontSize * 1.6),
    ).map(([x, y]) => ({ x, y, size }));
    if (!points.length) return [];

    const large = extent(points);
    const left = (this.width - large.width) / 2;
    const top = this.height * 0.47 - large.height / 2;

    const name = points.map((point) => {
      const x = (point.x - large.left) / large.width;
      const y = (point.y - large.top) / large.height;
      return {
        poster: { x: left + x * large.width, y: top + y * large.height, size },
        home: { x: small.left + x * small.width, y: small.top + y * small.height, size: type.glyphSize },
        stays: false,
      };
    });

    // Each of the hero's own points claims the closest glyph.
    for (const home of homes) {
      let closest: (typeof name)[number] | null = null;
      let best = Infinity;
      for (const entry of name) {
        if (entry.stays) continue;
        const distance = (entry.home.x - home.x) ** 2 + (entry.home.y - home.y) ** 2;
        if (distance < best) {
          best = distance;
          closest = entry;
        }
      }
      if (!closest) break;
      closest.home = home;
      closest.stays = true;
    }

    return name;
  }
}

/** The box a set of points covers, never empty so it is safe to divide by. */
function extent(points: Point[]) {
  let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const { x, y } of points) {
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  return { left, top, width: Math.max(1, right - left), height: Math.max(1, bottom - top) };
}
