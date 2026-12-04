// Draws the Wrapped summary as a printed till receipt, straight onto a canvas from the SummaryModel, and returns a PNG.
// Drawing from data (not from the card's DOM) keeps the export independent of CSS animation state, container queries,
// the sandboxed renderer's CSP and the web app's origin. A receipt carries no artwork, so no image is ever loaded and
// the canvas cannot be tainted.
import type { SummaryModel } from '../cardTypes';
import { barcodeBars, receiptRows, zigzag } from './receiptLayout';
import { fitLine, wrapLines, type Measure } from './textFit';

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;
export const FONT = '"Courier New", Courier, ui-monospace, Menlo, Consolas, monospace';

/** Colours, read from the live document's --wrapped-* tokens (fallbacks are the retro office values). */
export interface Palette {
  desk: string;
  deskTile: string;
  paper: string;
  ink: string;
  ink2: string;
}

export function readPalette(): Palette {
  const cs = getComputedStyle(document.documentElement);
  const get = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
  return {
    desk: get('--wrapped-petrol', '#0f5f66'),
    deskTile: get('--wrapped-night', '#1b1530'),
    paper: get('--wrapped-paper', '#fbf7ea'),
    ink: get('--wrapped-paper-ink', '#2b231c'),
    ink2: get('--wrapped-tea', '#3b2a1e'),
  };
}

/** True for a source that cannot taint a canvas: same-origin object URLs and data URIs. */
export function isSafeImageSrc(src: string | null | undefined): src is string {
  return !!src && /^(blob:|data:)/.test(src);
}

const RW = 780; // receipt width
const PAD = 52;
const TOOTH = 26;
const DEPTH = 14;

/** Lays the receipt out from `top` and draws it (paper first, then text). Returns its height. */
function drawReceipt(ctx: CanvasRenderingContext2D, model: SummaryModel, p: Palette, top: number): number {
  const inner = RW - PAD * 2;
  const font = (weight: number, px: number) => {
    ctx.font = `${weight} ${px}px ${FONT}`;
  };
  const measure: Measure = (t) => ctx.measureText(t).width;
  const ops: (() => void)[] = [];
  let y = top + DEPTH + 60;
  const at = (fn: (yy: number) => void, h: number) => {
    const yy = y;
    ops.push(() => fn(yy));
    y += h;
  };
  const centre = (text: string, px: number, weight: number, h: number, colour: string) =>
    at((yy) => {
      font(weight, px);
      ctx.fillStyle = colour;
      ctx.textAlign = 'center';
      ctx.fillText(fitLine(measure, text, inner), RW / 2, yy);
    }, h);

  for (const r of receiptRows(model)) {
    switch (r.kind) {
      case 'title':
        font(700, 40);
        centre(r.text, 40, 700, 52, p.ink);
        break;
      case 'centre':
        font(400, 28);
        centre(r.text, 28, 400, 42, p.ink2);
        break;
      case 'divider':
        y += 8;
        at((yy) => {
          ctx.strokeStyle = p.ink2;
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          ctx.setLineDash([1, 10]);
          ctx.beginPath();
          ctx.moveTo(PAD, yy);
          ctx.lineTo(RW - PAD, yy);
          ctx.stroke();
          ctx.setLineDash([]);
        }, 44);
        break;
      case 'kv':
        font(400, 34);
        at((yy) => {
          font(400, 34);
          ctx.fillStyle = p.ink;
          ctx.textAlign = 'left';
          ctx.fillText(r.label, PAD, yy);
          const value = fitLine(measure, r.value, inner - measure(r.label) - 80);
          font(700, 34);
          const valueW = measure(value);
          ctx.textAlign = 'right';
          ctx.fillText(value, RW - PAD, yy);
          // Dot leader: the slack between label and value, as on a till slip.
          font(400, 34);
          const from = PAD + measure(r.label) + 14;
          const to = RW - PAD - valueW - 14;
          const dotW = measure('.');
          const dots = Math.floor((to - from) / dotW);
          if (dots > 0) {
            ctx.textAlign = 'right';
            ctx.fillText('.'.repeat(dots), to, yy);
          }
        }, 52);
        break;
      case 'heading':
        y += 6;
        at((yy) => {
          font(700, 28);
          ctx.fillStyle = p.ink2;
          ctx.textAlign = 'left';
          ctx.fillText(r.text.split('').join(' '), PAD, yy);
        }, 46);
        break;
      case 'item':
        at((yy) => {
          ctx.textAlign = 'left';
          font(900, 32);
          ctx.fillStyle = p.ink;
          ctx.fillText(fitLine(measure, r.text, inner), PAD, yy);
        }, 46);
        break;
      case 'total': {
        font(700, 34);
        const labelW = measure(r.label);
        font(700, 30);
        const wrapped = wrapLines(measure, r.text, inner - labelW - 30, 3);
        at(
          (yy) => {
            font(700, 34);
            ctx.fillStyle = p.ink;
            ctx.textAlign = 'left';
            ctx.fillText(r.label, PAD, yy);
            font(700, 30);
            ctx.textAlign = 'right';
            wrapped.forEach((l, i) => ctx.fillText(l, RW - PAD, yy + i * 40));
          },
          40 * Math.max(1, wrapped.length) + 24
        );
        break;
      }
      case 'barcode':
        y += 6;
        at((yy) => {
          ctx.fillStyle = p.ink;
          const bars = barcodeBars(model.name);
          const unit = inner / (bars.reduce((s, b) => s + b, 0) * 2);
          let x = PAD;
          for (const b of bars) {
            ctx.fillRect(x, yy, b * unit, 110);
            x += b * unit * 2;
          }
        }, 150);
        break;
      case 'footer':
        font(400, 26);
        centre(r.text, 26, 400, 36, p.ink2);
        break;
    }
  }
  const height = y + 14 - top;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = p.paper;
  ctx.beginPath();
  const edge = zigzag(RW, TOOTH, DEPTH);
  edge.forEach((pt, i) => (i ? ctx.lineTo(pt.x, top + pt.y) : ctx.moveTo(pt.x, top + pt.y)));
  for (let i = edge.length - 1; i >= 0; i--) ctx.lineTo(edge[i].x, top + height - edge[i].y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ops.forEach((op) => op());
  return height;
}

/** Pure drawing: everything the PNG shows, onto any 1080x1350 2D context. */
export function drawSummary(ctx: CanvasRenderingContext2D, model: SummaryModel, p: Palette = readPalette()): void {
  const W = CARD_WIDTH;
  const H = CARD_HEIGHT;
  // The desk: carpet tiles.
  ctx.fillStyle = p.desk;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = p.deskTile;
  const tile = 90;
  for (let ty = 0; ty < H; ty += tile)
    for (let tx = 0; tx < W; tx += tile) if ((tx / tile + ty / tile) % 2 === 0) ctx.fillRect(tx, ty, tile, tile);

  // Measure with nothing visible, then draw centred and slightly askew.
  ctx.save();
  ctx.globalAlpha = 0;
  const height = drawReceipt(ctx, model, p, 0);
  ctx.restore();
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate((-1.8 * Math.PI) / 180);
  ctx.scale(0.93, 0.93); // leave a margin of desk around the paper
  ctx.translate(-RW / 2, -H / 2);
  drawReceipt(ctx, model, p, Math.max(40, (H - height) / 2));
  ctx.restore();
}

export async function renderSummaryPng(model: SummaryModel, palette: Palette = readPalette()): Promise<Blob> {
  // Canvas never waits for fonts: load the weights we draw before measuring anything.
  await Promise.all([400, 700].map((w) => document.fonts.load(`${w} 40px ${FONT}`))).catch(() => undefined);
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
