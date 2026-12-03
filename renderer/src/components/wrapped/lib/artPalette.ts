// Colours from artwork for the Wrapped summary (the PNG and, if it likes, the in-app card), like a streaming
// "year in review" poster: two or three vivid hues lifted from the person's top track art. Deterministic, and every
// colour is made safe to sit text on (see readableBackdrop).
//
// The pure parts (pickPalette, contrast, readableBackdrop) take plain arrays so they test without a canvas. Images
// reach the sampler only as blob: or data: URLs from the image cache, so reading pixels never hits a tainted canvas.

export type RGB = [number, number, number];

/** WCAG relative luminance of an sRGB colour (0..255 channels). */
export function luminance([r, g, b]: RGB): number {
  const f = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

/** WCAG contrast ratio (1..21). */
export function contrastRatio(a: RGB, b: RGB): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** `fg` at `alpha` laid over `bg`. */
export function blend(fg: RGB, alpha: number, bg: RGB): RGB {
  return [0, 1, 2].map((i) => Math.round(fg[i] * alpha + bg[i] * (1 - alpha))) as RGB;
}

/** "#rrggbb", "#rgb", "rgb(…)" / "rgba(…)" or "r, g, b" to RGB; null if it is none of those. */
export function parseColour(css: string): RGB | null {
  const s = css.trim();
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
  if (hex) {
    const h = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join('') : hex[1];
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
  }
  const nums = /^(?:rgba?\()?\s*(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)/.exec(s);
  return nums ? ([1, 2, 3].map((i) => Math.min(255, Math.round(Number(nums[i])))) as RGB) : null;
}

export const toRgbString = ([r, g, b]: RGB) => `rgb(${r}, ${g}, ${b})`;

function hsv([r, g, b]: RGB): { h: number; s: number; v: number } {
  const R = r / 255;
  const G = g / 255;
  const B = b / 255;
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const d = max - min;
  let h = 0;
  if (d > 0) {
    if (max === R) h = ((G - B) / d) % 6;
    else if (max === G) h = (B - R) / d + 2;
    else h = (R - G) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: max === 0 ? 0 : d / max, v: max };
}

const BUCKETS = 12; // 30 degrees of hue each

/**
 * The most prominent vivid hues in RGBA pixel data, best first, at most `count`. Near-black, near-white and grey
 * pixels are ignored; hues are at least one bucket apart; each colour is the average of its bucket. Empty when the
 * image has nothing colourful in it (the caller falls back).
 */
export function pickPalette(rgba: ArrayLike<number>, count = 3): RGB[] {
  const sums = Array.from({ length: BUCKETS }, () => ({ r: 0, g: 0, b: 0, n: 0, score: 0 }));
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    if (rgba[i + 3] < 200) continue;
    const px: RGB = [rgba[i], rgba[i + 1], rgba[i + 2]];
    const { h, s, v } = hsv(px);
    if (s < 0.28 || v < 0.22 || (v > 0.95 && s < 0.4)) continue;
    const b = sums[Math.floor(h / (360 / BUCKETS)) % BUCKETS];
    b.r += px[0];
    b.g += px[1];
    b.b += px[2];
    b.n++;
    b.score += s * Math.min(1, v + 0.2);
  }
  const ranked = sums
    .map((b, i) => ({ ...b, i }))
    .filter((b) => b.n > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i);
  const chosen: typeof ranked = [];
  for (const b of ranked) {
    const adjacent = chosen.some((c) => {
      const d = Math.abs(c.i - b.i);
      return Math.min(d, BUCKETS - d) < 2;
    });
    if (!adjacent) chosen.push(b);
    if (chosen.length === count) break;
  }
  // Fewer distinct hues than asked for: allow neighbours rather than return a short palette from a colourful image.
  for (const b of ranked) {
    if (chosen.length >= Math.min(count, ranked.length)) break;
    if (!chosen.includes(b)) chosen.push(b);
  }
  return chosen.map((b) => [Math.round(b.r / b.n), Math.round(b.g / b.n), Math.round(b.b / b.n)] as RGB);
}

/**
 * Darkens `colour` (towards black, keeping hue) until `text` laid over it reaches `min` contrast. `text` may be
 * translucent: pass its alpha and it is judged as blended over the colour, the way it is drawn.
 */
export function readableBackdrop(colour: RGB, text: RGB, textAlpha = 1, min = 4.5): RGB {
  let c = colour;
  for (let step = 0; step < 40; step++) {
    if (contrastRatio(blend(text, textAlpha, c), c) >= min) return c;
    c = c.map((v) => Math.floor(v * 0.92)) as RGB;
  }
  return [0, 0, 0];
}

/** Always `count` colours: a short palette is topped up with darker and lighter takes on its first colour. */
export function padPalette(colours: RGB[], fallback: RGB[], count = 3): RGB[] {
  const base = colours.length > 0 ? colours : fallback;
  const out = base.slice(0, count);
  const seed = out[0] ?? ([40, 44, 80] as RGB);
  const shades = [0.7, 1.25, 0.5];
  for (let i = 0; out.length < count; i++) {
    out.push(seed.map((v) => Math.max(0, Math.min(255, Math.round(v * shades[i % shades.length])))) as RGB);
  }
  return out;
}

/** Samples an already-loaded image (a blob: or data: source) on a small offscreen canvas. [] if it cannot be read. */
export function paletteFromImage(img: HTMLImageElement, count = 3): RGB[] {
  try {
    const size = 32;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return [];
    ctx.drawImage(img, 0, 0, size, size);
    return pickPalette(ctx.getImageData(0, 0, size, size).data, count);
  } catch {
    return [];
  }
}

/** The first image in `images` (top track, then top artist, ...) that has colour in it wins; else the fallback. */
export function paletteFromImages(
  images: (HTMLImageElement | null | undefined)[],
  fallback: RGB[],
  count = 3
): { colours: RGB[]; fromArt: boolean } {
  for (const img of images) {
    if (!img || !(img.naturalWidth > 0)) continue;
    const found = paletteFromImage(img, count);
    if (found.length > 0) return { colours: padPalette(found, fallback, count), fromArt: true };
  }
  return { colours: padPalette([], fallback, count), fromArt: false };
}

/**
 * Same thing from art URLs, for the in-app card: resolves through the image cache (blob: URLs, same origin).
 * `load` is injectable for tests.
 */
export async function resolveArtPalette(
  urls: (string | null | undefined)[],
  fallback: RGB[],
  load: (url: string) => Promise<HTMLImageElement | null>,
  count = 3
): Promise<{ colours: RGB[]; fromArt: boolean }> {
  const images: (HTMLImageElement | null)[] = [];
  for (const url of urls) {
    images.push(url ? await load(url).catch(() => null) : null);
    const last = images[images.length - 1];
    if (last && last.naturalWidth > 0 && paletteFromImage(last, count).length > 0) break;
  }
  return paletteFromImages(images, fallback, count);
}
