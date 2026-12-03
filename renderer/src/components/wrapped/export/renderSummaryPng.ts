// Draws the Wrapped summary straight onto a canvas from the SummaryModel and returns a PNG. Drawing from data (not
// from the card's DOM) keeps the export independent of CSS animation state, container queries, the sandboxed
// renderer's CSP (a DOM-to-SVG snapshot has to fetch and inline fonts and images) and the web app's origin.
//
// Artwork only ever comes from the image cache as a blob: URL (same origin), so the canvas is never tainted. Art that
// cannot be loaded is drawn as a tinted placeholder with initials; the export never fails for want of a picture.
import { fetchImage } from '../../../lib/imageCache';
import type { SummaryModel } from '../cardTypes';
import { paletteFromImages, parseColour, readableBackdrop, type RGB } from '../lib/artPalette';
import { fitLine, initials, wrapLines, type Measure } from './textFit';

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;
export const FONT = '"Manrope Variable", "Segoe UI", -apple-system, sans-serif';
const ART_TIMEOUT_MS = 6000;

/** The design tokens the card uses, read from the live document so one edit in global.css retunes the PNG. */
export interface Palette {
  bg: string;
  bg1: string;
  /** Background hues: from the top artwork, or the brand --series-* tokens when there is none. */
  accents: RGB[];
  /** The secondary text colour as numbers, so the background can be made readable under it. */
  text2Rgb: RGB;
  text2Alpha: number;
  /** "r, g, b" */
  tint: string;
  text: string;
  text2: string;
}

export function readPalette(): Palette {
  const cs = getComputedStyle(document.documentElement);
  const get = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
  return {
    bg: get('--bg', '#12131f'),
    bg1: get('--bg-1', '#1b1d2e'),
    accents: [
      parseColour(get('--series-1', '#3987e5')) ?? [57, 135, 229],
      parseColour(get('--series-7', '#9085e9')) ?? [144, 133, 233],
      parseColour(get('--series-5', '#d55181')) ?? [213, 81, 129],
    ],
    text2Rgb: [224, 228, 252],
    text2Alpha: Number(/,\s*([\d.]+)\)\s*$/.exec(get('--text-3', ''))?.[1] ?? 0.64),
    tint: get('--tint', '150, 158, 255'),
    text: get('--text', 'rgba(246, 247, 255, 0.93)'),
    text2: get('--text-3', 'rgba(224, 228, 252, 0.64)'),
  };
}

const tinted = (p: Palette, a: number) => `rgba(${p.tint}, ${a})`;

/** True for a source that cannot taint a canvas: same-origin object URLs and data URIs. */
export function isSafeImageSrc(src: string | null | undefined): src is string {
  return !!src && /^(blob:|data:)/.test(src);
}

/** Loads artwork as a same-origin image, or null on any failure or timeout. */
export async function loadArt(url: string | null): Promise<HTMLImageElement | null> {
  if (!url) return null;
  try {
    const src = await Promise.race([
      fetchImage(url),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), ART_TIMEOUT_MS)),
    ]);
    if (!isSafeImageSrc(src)) return null;
    const img = new Image();
    img.src = src;
    await img.decode();
    return img;
  } catch {
    return null;
  }
}

function drawArt(
  ctx: CanvasRenderingContext2D,
  p: Palette,
  img: HTMLImageElement | null,
  label: string,
  x: number,
  y: number,
  size: number,
  radius: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, radius);
  ctx.clip();
  if (img && img.naturalWidth > 0) {
    // Cover-crop to a square.
    const s = Math.min(img.naturalWidth, img.naturalHeight);
    ctx.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, x, y, size, size);
  } else {
    ctx.fillStyle = tinted(p, 0.16);
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = p.text2;
    ctx.font = `700 ${Math.round(size * 0.34)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(initials(label) || '♪', x + size / 2, y + size / 2 + 2);
  }
  ctx.restore();
}

/** Letter-spaced capitals for kickers (canvas letterSpacing is not in every engine). */
const spaced = (text: string) => text.toUpperCase().split('').join(' ');

export interface SummaryImages {
  tracks: (HTMLImageElement | null)[];
  artists: (HTMLImageElement | null)[];
}

/** Pure drawing: everything the PNG shows, onto any 1080x1350 2D context, with art already loaded (or null). */
export function drawSummary(
  ctx: CanvasRenderingContext2D,
  model: SummaryModel,
  images: SummaryImages,
  p: Palette = readPalette()
): void {
  const W = CARD_WIDTH;
  const H = CARD_HEIGHT;
  const pad = 80;
  const inner = W - pad * 2;
  const font = (weight: number, px: number) => {
    ctx.font = `${weight} ${px}px ${FONT}`;
  };
  const measure: Measure = (t) => ctx.measureText(t).width;
  const left = () => {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  };

  // Background: the room, then the artwork's hues as soft washes from the top. Each wash fades to nothing, so it
  // blends into whatever is underneath. Every hue is first darkened until the weakest text on the card (the
  // secondary text) reads at 4.5:1 or better over it, and a wash is never more opaque than the colour tested.
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, p.bg1);
  bgGrad.addColorStop(1, p.bg);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);
  const hues = p.accents.map((c) => readableBackdrop(c, p.text2Rgb, p.text2Alpha));
  const spots = [
    { x: 150, y: 40, r: 820 },
    { x: 940, y: 90, r: 760 },
    { x: 540, y: 300, r: 640 },
  ];
  hues.slice(0, spots.length).forEach((c, i) => {
    const { x, y: cy, r } = spots[i];
    const wash = ctx.createRadialGradient(x, cy, 0, x, cy, r);
    wash.addColorStop(0, `rgba(${c.join(', ')}, 0.85)`);
    wash.addColorStop(1, `rgba(${c.join(', ')}, 0)`);
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, W, H);
  });

  left();
  let y = 112;
  ctx.fillStyle = p.text;
  font(700, 30);
  ctx.fillText(spaced(`TrueTunes Wrapped ${model.year}`), pad, y);

  if (model.period) {
    y += 44;
    font(600, 30);
    ctx.fillStyle = p.text2;
    ctx.fillText(fitLine(measure, model.period, inner), pad, y);
    ctx.fillStyle = p.text;
    y += 4;
  }

  y += 92;
  font(800, 84);
  ctx.fillText(fitLine(measure, model.name, inner), pad, y);

  if (model.labelTitle) {
    y += 62;
    font(700, 44);
    const text = `${model.labelEmoji ? `${model.labelEmoji} ` : ''}${model.labelTitle}`;
    ctx.fillText(fitLine(measure, text, inner), pad, y);
  }

  y += 150;
  font(800, 132);
  const queues = model.queues.toLocaleString('en-GB');
  ctx.fillText(queues, pad, y);
  const qw = measure(queues);
  font(600, 38);
  ctx.fillStyle = p.text2;
  ctx.fillText('tracks queued', pad + qw + 24, y - 6);
  y += 62;
  font(700, 40);
  ctx.fillStyle = p.text;
  ctx.fillText(`#${model.rank} of ${model.of} in the office`, pad, y);

  const sectionTitle = (title: string) => {
    ctx.fillStyle = p.text2;
    font(700, 26);
    ctx.fillText(spaced(title), pad, y);
    y += 10;
  };

  y += 76;
  const tracks = model.topTracks.slice(0, 3);
  if (tracks.length > 0) {
    sectionTitle('Top tracks');
    const art = 92;
    tracks.forEach((t, i) => {
      y += 14;
      ctx.fillStyle = tinted(p, 0.06);
      ctx.beginPath();
      ctx.roundRect(pad - 16, y - 8, inner + 32, art + 16, 22);
      ctx.fill();
      drawArt(ctx, p, images.tracks[i] ?? null, t.title, pad, y, art, 14);
      const tx = pad + art + 28;
      const tw = inner - art - 28 - 8;
      left();
      font(700, 36);
      ctx.fillStyle = p.text;
      ctx.fillText(fitLine(measure, `${i + 1}. ${t.title}`, tw), tx, y + 40);
      font(500, 30);
      ctx.fillStyle = p.text2;
      ctx.fillText(fitLine(measure, t.artist, tw), tx, y + 78);
      y += art + 16;
    });
  }

  y += 54;
  const artists = model.topArtists.slice(0, 3);
  if (artists.length > 0) {
    sectionTitle('Top artists');
    y += 14;
    const colW = inner / 3;
    const disc = 120;
    artists.forEach((a, i) => {
      const cx = pad + colW * i + colW / 2;
      drawArt(ctx, p, images.artists[i] ?? null, a.name, cx - disc / 2, y, disc, disc / 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      font(700, 30);
      ctx.fillStyle = p.text;
      ctx.fillText(fitLine(measure, a.name, colW - 20), cx, y + disc + 40);
    });
    y += disc + 40;
  }

  left();
  font(600, 32);
  ctx.fillStyle = p.text;
  const tagLines = wrapLines(measure, model.tagline, inner, 2);
  let ty = Math.max(y + 56, H - 40 - (tagLines.length - 1) * 42);
  for (const line of tagLines) {
    ctx.fillText(line, pad, ty);
    ty += 42;
  }
}

export async function renderSummaryPng(model: SummaryModel, palette: Palette = readPalette()): Promise<Blob> {
  // Canvas never waits for fonts: load the weights we draw before measuring anything.
  await Promise.all([500, 600, 700, 800].map((w) => document.fonts.load(`${w} 40px ${FONT}`))).catch(() => undefined);
  await document.fonts.ready;

  const [tracks, artists] = await Promise.all([
    Promise.all(model.topTracks.slice(0, 3).map((t) => loadArt(t.imageUrl))),
    Promise.all(model.topArtists.slice(0, 3).map((a) => loadArt(a.imageUrl))),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available');
  // Colours from the #1 track's art, then the #1 artist's, else the brand tokens.
  const fromArt = paletteFromImages([tracks[0], artists[0], tracks[1], artists[1]], palette.accents);
  drawSummary(ctx, model, { tracks, artists }, { ...palette, accents: fromArt.colours });

  return new Promise<Blob>((resolve, reject) => {
    try {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG encoding failed'))), 'image/png');
    } catch (err) {
      reject(err instanceof Error ? err : new Error('PNG encoding failed'));
    }
  });
}
