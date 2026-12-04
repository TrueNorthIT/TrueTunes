// Draws the Wrapped summary as the closed personnel file, straight onto a canvas from the SummaryModel, and returns a PNG.
// Drawing from data (not from the card's DOM) keeps the export independent of CSS animation state, container queries,
// the sandboxed renderer's CSP and the web app's origin. The file carries no artwork, so no image is ever loaded and
// the canvas cannot be tainted.
import type { SummaryModel } from '../cardTypes';
import { fileCover, fitItem, fitSize, speckles, type FileCover } from './fileLayout';
import { fitLine, wrapLines, type Measure } from './textFit';

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;
export const SERIF = 'Georgia, "Times New Roman", Times, serif';
export const MONO = '"Courier New", Courier, ui-monospace, Menlo, Consolas, monospace';

type ExportModel = SummaryModel & { share?: number | null };

/** Colours, read from the live document's --wrapped-file-* tokens (fallbacks are the approved demo's values). */
export interface Palette {
  wall: string;
  wallDark: string;
  manila: string;
  manilaDark: string;
  paper: string;
  ink: string;
  mute: string;
  stamp: string;
}

export function readPalette(): Palette {
  const cs = getComputedStyle(document.documentElement);
  const get = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
  return {
    wall: get('--wrapped-file-cabinet', '#3f4f47'),
    wallDark: get('--wrapped-file-cabinet-deep', '#33413a'),
    manila: get('--wrapped-file-manila', '#dcbf80'),
    manilaDark: get('--wrapped-file-manila-deep', '#c8a65a'),
    paper: get('--wrapped-file-card', '#f4efe1'),
    ink: get('--wrapped-file-ink', '#1d1c1a'),
    mute: get('--wrapped-file-mute', '#55514a'),
    stamp: get('--wrapped-file-stamp', '#9a1f1b'),
  };
}

/** True for a source that cannot taint a canvas: same-origin object URLs and data URIs. */
export function isSafeImageSrc(src: string | null | undefined): src is string {
  return !!src && /^(blob:|data:)/.test(src);
}

const FOLDER_X = 90;
const FOLDER_W = CARD_WIDTH - FOLDER_X * 2;
const FOLDER_PAD = 30;
const SLIP_PAD = 48;
const SLIP_W = FOLDER_W - FOLDER_PAD * 2;
const INNER = SLIP_W - SLIP_PAD * 2;
const TAB_H = 64;
const BORDER = 4;
const STAMP_PX = 40;
const STAMP_GAP = 5;

type Op = (ctx: CanvasRenderingContext2D, y: number) => void;

/** The type as a red rubber stamp: double border, spaced capitals, worn ink, a little askew. */
function drawStamp(g: CanvasRenderingContext2D, text: string, cx: number, cy: number, w: number, p: Palette) {
  const h = STAMP_PX + 38;
  g.save();
  g.translate(cx, cy);
  g.rotate((-6 * Math.PI) / 180);
  g.strokeStyle = p.stamp;
  g.fillStyle = p.stamp;
  g.lineWidth = 5;
  g.strokeRect(-w / 2, -h / 2, w, h);
  g.lineWidth = 2;
  g.strokeRect(-w / 2 - 7, -h / 2 - 7, w + 14, h + 14);
  g.font = `700 ${STAMP_PX}px ${SERIF}`;
  g.textAlign = 'left';
  const chars = Array.from(text);
  const total = chars.reduce((s, ch) => s + g.measureText(ch).width + STAMP_GAP, -STAMP_GAP);
  let x = -total / 2;
  for (const ch of chars) {
    g.fillText(ch, x, STAMP_PX * 0.34);
    x += g.measureText(ch).width + STAMP_GAP;
  }
  // Worn ink: flecks of the slip's paper over the stamp.
  g.fillStyle = p.paper;
  for (const s of speckles(text)) g.fillRect(-w / 2 + s.x * w, -h / 2 + s.y * h, 3, 2);
  g.restore();
}

/** Lays the slip out top to bottom as drawing ops at their offsets; returns the ops and the slip height. */
function layoutSlip(ctx: CanvasRenderingContext2D, c: FileCover, p: Palette) {
  const ops: { y: number; op: Op }[] = [];
  let y = SLIP_PAD;
  const font = (g: CanvasRenderingContext2D, style: string, px: number, family: string) => {
    g.font = `${style} ${px}px ${family}`;
  };
  const measureAt = (family: string) => (t: string, px: number) => {
    font(ctx, '700', px, family);
    return ctx.measureText(t).width;
  };
  const mono: Measure = (t) => ctx.measureText(t).width;
  const put = (h: number, op: Op) => {
    ops.push({ y, op });
    y += h;
  };
  const rule = () =>
    put(40, (g, yy) => {
      g.fillStyle = p.ink;
      g.fillRect(SLIP_PAD, yy + 18, INNER, 4);
    });

  put(36, (g, yy) => {
    font(g, '700', 26, MONO);
    g.fillStyle = p.mute;
    g.textAlign = 'left';
    g.fillText('PERSONNEL FILE', SLIP_PAD, yy + 26);
  });

  const nm = fitSize(measureAt(SERIF), c.name, INNER, [84, 72, 62, 54]);
  put(nm.px + 14, (g, yy) => {
    font(g, '700', nm.px, SERIF);
    g.fillStyle = p.ink;
    g.textAlign = 'left';
    g.fillText(nm.text, SLIP_PAD, yy + nm.px * 0.88);
  });

  // Period on the left, the rubber stamp on the right: their own row, so the name never sits under the ink.
  let stampText = '';
  let stampW = 0;
  if (c.stamp) {
    stampText = c.stamp;
    font(ctx, '700', STAMP_PX, SERIF);
    const width = (t: string) => Array.from(t).reduce((s, ch) => s + ctx.measureText(ch).width + STAMP_GAP, 0) + 52;
    while (stampText.length > 4 && width(stampText) > INNER - 60) stampText = stampText.slice(0, -2).trimEnd() + '…';
    stampW = width(stampText);
  }
  if (c.period) {
    const period = c.period;
    put(48, (g, yy) => {
      font(g, '400', 30, MONO);
      g.fillStyle = p.mute;
      g.textAlign = 'left';
      g.fillText(fitLine(mono, period, INNER), SLIP_PAD, yy + 30);
    });
  }
  if (c.stamp) put(112, (g, yy) => drawStamp(g, stampText, SLIP_PAD + INNER - stampW / 2 - 8, yy + 58, stampW, p));
  rule();

  // The figures: big, with plain labels.
  // Columns share the slip by how much each figure needs, so "22nd of 38" is never squeezed by "15%".
  const need = c.figures.map(
    (f) => Math.max(measureAt(SERIF)(f.value, 56), measureAt(MONO)(f.label.toUpperCase(), 24)) + 24
  );
  const spare = (INNER - need.reduce((s, n) => s + n, 0)) / c.figures.length;
  const widths = need.map((n) => n + spare);
  const starts = widths.map((_, i) => widths.slice(0, i).reduce((s, w) => s + w, 0));
  // One size for every figure: the largest at which the widest still fits its column.
  const figPx = Math.min(
    ...c.figures.map((f, i) => fitSize(measureAt(SERIF), f.value, widths[i] - 16, [92, 78, 64, 52, 44]).px)
  );
  put(150, (g, yy) => {
    c.figures.forEach((f, i) => {
      const x = SLIP_PAD + starts[i];
      font(g, '700', figPx, SERIF);
      g.fillStyle = p.ink;
      g.textAlign = 'left';
      g.fillText(fitLine(mono, f.value, widths[i] - 16), x, yy + 88);
      font(g, '700', 24, MONO);
      g.fillStyle = p.mute;
      g.fillText(fitLine(mono, f.label.toUpperCase(), widths[i] - 16), x, yy + 130);
    });
  });
  rule();

  const list = (heading: string, lines: ((m: Measure) => string)[]) => {
    if (!lines.length) return;
    put(42, (g, yy) => {
      font(g, '700', 26, MONO);
      g.fillStyle = p.mute;
      g.textAlign = 'left';
      g.fillText(heading, SLIP_PAD, yy + 28);
    });
    for (const line of lines)
      put(44, (g, yy) => {
        font(g, '700', 30, MONO);
        g.fillStyle = p.ink;
        g.textAlign = 'left';
        g.fillText(line(mono), SLIP_PAD, yy + 30);
      });
    y += 14;
  };
  // Measure the list lines in the size they are drawn at.
  font(ctx, '700', 30, MONO);
  list(
    'TOP TRACKS',
    c.tracks.map((t) => (m) => fitItem(m, t.prefix, t.title, t.artist, INNER))
  );
  list(
    'TOP ARTISTS',
    c.artists.map((a) => (m) => fitLine(m, a, INNER))
  );

  y += 6;
  font(ctx, 'italic 700', 48, SERIF);
  const tag = wrapLines((t) => ctx.measureText(t).width, `“${c.tagline}”`, INNER, 2);
  put(58 * tag.length + 18, (g, yy) => {
    font(g, 'italic 700', 48, SERIF);
    g.fillStyle = p.ink;
    g.textAlign = 'left';
    tag.forEach((l, i) => g.fillText(l, SLIP_PAD, yy + 44 + i * 58));
  });

  font(ctx, '400', 26, MONO);
  put(46, (g, yy) => {
    font(g, '400', 26, MONO);
    g.fillStyle = p.mute;
    g.textAlign = 'left';
    g.fillText(fitLine(mono, c.filed, INNER), SLIP_PAD, yy + 26);
  });
  return { ops, height: y + SLIP_PAD - 18 };
}

/** Pure drawing: everything the PNG shows, onto any 1080x1350 2D context. */
export function drawSummary(ctx: CanvasRenderingContext2D, model: ExportModel, p: Palette = readPalette()): void {
  const W = CARD_WIDTH;
  const H = CARD_HEIGHT;
  const cover = fileCover(model);

  // The filing-cabinet wall, with drawer-front seams.
  const wall = ctx.createLinearGradient(0, 0, 0, H);
  wall.addColorStop(0, p.wall);
  wall.addColorStop(1, p.wallDark);
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = p.wallDark;
  for (let sy = 150; sy < H; sy += 240) ctx.fillRect(0, sy, W, 4);

  const { ops, height } = layoutSlip(ctx, cover, p);
  const bodyH = height + FOLDER_PAD * 2;
  const top = Math.round((H - bodyH - TAB_H) / 2) + TAB_H;

  // The folder: a hard offset shadow, the manila body, then the tab.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.fillRect(FOLDER_X + 14, top + 14, FOLDER_W, bodyH);
  const body = ctx.createLinearGradient(0, top, 0, top + bodyH);
  body.addColorStop(0, p.manila);
  body.addColorStop(1, p.manilaDark);
  ctx.fillStyle = body;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = BORDER;
  ctx.fillRect(FOLDER_X, top, FOLDER_W, bodyH);
  ctx.strokeRect(FOLDER_X, top, FOLDER_W, bodyH);

  ctx.font = `700 26px ${MONO}`;
  const tabText = fitLine((t) => ctx.measureText(t).width, cover.tab, FOLDER_W - 140);
  const tabW = ctx.measureText(tabText).width + 56;
  ctx.fillStyle = p.manila;
  ctx.fillRect(FOLDER_X, top - TAB_H, tabW, TAB_H + BORDER);
  ctx.strokeRect(FOLDER_X, top - TAB_H, tabW, TAB_H + BORDER);
  ctx.fillRect(FOLDER_X + BORDER, top - BORDER, tabW - BORDER * 2, BORDER * 2);
  ctx.fillStyle = p.ink;
  ctx.textAlign = 'left';
  ctx.fillText(tabText, FOLDER_X + 28, top - TAB_H / 2 + 9);

  // The record slip.
  const sx = FOLDER_X + FOLDER_PAD;
  const sy = top + FOLDER_PAD;
  ctx.fillStyle = p.paper;
  ctx.fillRect(sx, sy, SLIP_W, height);
  ctx.strokeStyle = p.ink;
  ctx.strokeRect(sx, sy, SLIP_W, height);
  for (const { y, op } of ops) {
    ctx.save();
    ctx.translate(sx, sy);
    op(ctx, y);
    ctx.restore();
  }
}

export async function renderSummaryPng(model: ExportModel, palette: Palette = readPalette()): Promise<Blob> {
  // Canvas never waits for fonts: load the faces we draw before measuring anything.
  await Promise.all([
    document.fonts.load(`700 40px ${SERIF}`),
    document.fonts.load(`italic 700 40px ${SERIF}`),
    document.fonts.load(`400 26px ${MONO}`),
    document.fonts.load(`700 26px ${MONO}`),
  ]).catch(() => undefined);
  await document.fonts.ready;

  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available');
  drawSummary(ctx, model, palette);

  return new Promise<Blob>((resolve, reject) => {
    try {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG encoding failed'))), 'image/png');
    } catch (err) {
      reject(err instanceof Error ? err : new Error('PNG encoding failed'));
    }
  });
}
