// The receipt content as plain rows, kept apart from drawing so the lines, the barcode and the ordinals test without a canvas.
import type { SummaryModel } from '../cardTypes';

export type ReceiptRow =
  | { kind: 'title'; text: string }
  | { kind: 'centre'; text: string }
  | { kind: 'divider' }
  | { kind: 'kv'; label: string; value: string }
  | { kind: 'heading'; text: string }
  | { kind: 'item'; text: string }
  | { kind: 'total'; label: string; text: string }
  | { kind: 'barcode' }
  | { kind: 'footer'; text: string };

/** Between a track and its artist on a receipt line. */
export const ITEM_SEP = ' — ';

/** 1 to "1st", 2 to "2nd", 11 to "11th", 23 to "23rd". */
export function ordinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  return `${n}${({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'}`;
}

/** Deterministic bar widths (1 to 4 units) from a string: the same name always prints the same barcode. */
export function barcodeBars(seed: string, count = 56): number[] {
  let h = 2166136261;
  for (const ch of seed) {
    h ^= ch.codePointAt(0) ?? 0;
    h = Math.imul(h, 16777619) >>> 0;
  }
  h = h || 1;
  const bars: number[] = [];
  for (let i = 0; i < count; i++) {
    h ^= h << 13;
    h >>>= 0;
    h ^= h >>> 17;
    h ^= h << 5;
    h >>>= 0;
    bars.push((h % 4) + 1);
  }
  return bars;
}

export function receiptRows(model: SummaryModel): ReceiptRow[] {
  const rows: ReceiptRow[] = [{ kind: 'title', text: `TRUETUNES WRAPPED ${model.year}` }];
  if (model.period) rows.push({ kind: 'centre', text: model.period });
  rows.push({ kind: 'centre', text: `CASHIER: ${model.name.toUpperCase()}` }, { kind: 'divider' });
  rows.push({ kind: 'kv', label: 'QUEUES', value: model.queues.toLocaleString('en-GB') });
  rows.push({ kind: 'kv', label: 'RANK', value: `${ordinal(model.rank)} of ${model.of}` });
  if (model.labelTitle) rows.push({ kind: 'kv', label: 'LABEL', value: model.labelTitle });
  const tracks = model.topTracks.slice(0, 3);
  if (tracks.length) {
    rows.push({ kind: 'divider' }, { kind: 'heading', text: 'TOP TRACKS' });
    tracks.forEach((t, i) => rows.push({ kind: 'item', text: `${i + 1}. ${t.title}${ITEM_SEP}${t.artist}` }));
  }
  const artists = model.topArtists.slice(0, 3);
  if (artists.length) {
    rows.push({ kind: 'heading', text: 'TOP ARTISTS' });
    artists.forEach((a, i) => rows.push({ kind: 'item', text: `${i + 1}. ${a.name}` }));
  }
  rows.push({ kind: 'divider' }, { kind: 'total', label: 'TOTAL', text: model.tagline });
  rows.push(
    { kind: 'barcode' },
    { kind: 'footer', text: 'Printed on recycled tunes' },
    { kind: 'footer', text: 'No refunds' }
  );
  return rows;
}

/** Zig-zag edge points across `width`, alternating 0 and `depth`, for the torn top and bottom. */
export function zigzag(width: number, tooth: number, depth: number): { x: number; y: number }[] {
  const n = Math.max(2, Math.floor(width / tooth));
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i <= n; i++) pts.push({ x: (i * width) / n, y: i % 2 ? depth : 0 });
  return pts;
}
