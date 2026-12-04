// The personnel-file cover as plain data, kept apart from drawing so the lines, fitting and ordinals test without a canvas.
import type { SummaryModel } from '../cardTypes';
import { fitLine, type Measure } from './textFit';

/** Between a track and its artist on a file line. */
export const ITEM_SEP = ' — ';
export const RETENTION = 'Retention: forever';

export interface Figure {
  /** The big number: "640", "15%", "1st". */
  value: string;
  /** Its plain label: "Songs queued", "Office share", "League position". */
  label: string;
}

/** "1. Title — Artist" cut to fit: the title gives way first so the artist stays readable. */
export function fitItem(measure: Measure, prefix: string, title: string, artist: string, maxWidth: number): string {
  const whole = `${prefix}${title}${ITEM_SEP}${artist}`;
  if (measure(whole) <= maxWidth) return whole;
  const tail = `${ITEM_SEP}${artist}`;
  const room = maxWidth - measure(prefix) - measure(tail);
  if (room < measure('W…')) return fitLine(measure, whole, maxWidth);
  return `${prefix}${fitLine(measure, title, room)}${tail}`;
}

export interface FileCover {
  tab: string;
  name: string;
  period: string | null;
  figures: Figure[];
  /** The type, for the rubber stamp (upper case), or null when there is none. */
  stamp: string | null;
  tracks: { prefix: string; title: string; artist: string }[];
  artists: string[];
  tagline: string;
  filed: string;
}

/** 1 to "1st", 2 to "2nd", 11 to "11th", 23 to "23rd". */
export function ordinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  return `${n}${({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'}`;
}

/** The person's share of the office's queues as "15%", or null when the model has none. */
export function shareLabel(share: number | null | undefined): string | null {
  if (typeof share !== 'number' || !Number.isFinite(share) || share < 0) return null;
  return `${Math.round(share)}%`;
}

export function fileCover(model: SummaryModel & { share?: number | null }): FileCover {
  const figures: Figure[] = [{ value: model.queues.toLocaleString('en-GB'), label: 'Songs queued' }];
  const share = shareLabel(model.share);
  if (share) figures.push({ value: share, label: 'Office share' });
  figures.push({ value: `${ordinal(model.rank)} of ${model.of}`, label: 'League position' });
  return {
    tab: `PERSONNEL FILE · ${model.name.toUpperCase()}`,
    name: model.name,
    period: model.period || null,
    figures,
    stamp: model.labelTitle ? model.labelTitle.toUpperCase() : null,
    tracks: model.topTracks.slice(0, 3).map((t, i) => ({ prefix: `${i + 1}. `, title: t.title, artist: t.artist })),
    artists: model.topArtists.slice(0, 3).map((a, i) => `${i + 1}. ${a.name}`),
    tagline: model.tagline,
    filed: `Filed: December ${model.year} · ${RETENTION}`,
  };
}

/** The largest size from `sizes` (descending) at which `text` fits `maxWidth`; else the smallest, so the caller ellipsises. */
export function fitSize(
  measureAt: (text: string, px: number) => number,
  text: string,
  maxWidth: number,
  sizes: number[]
) {
  for (const px of sizes) if (measureAt(text, px) <= maxWidth) return { px, text };
  const px = sizes[sizes.length - 1];
  return { px, text: fitLine((t) => measureAt(t, px), text, maxWidth) };
}

/** Deterministic speckle positions (0 to 1) for the rubber stamp's worn ink: the same label always wears the same way. */
export function speckles(seed: string, count = 70): { x: number; y: number }[] {
  let h = 2166136261;
  for (const ch of seed) {
    h ^= ch.codePointAt(0) ?? 0;
    h = Math.imul(h, 16777619) >>> 0;
  }
  h = h || 1;
  const next = () => {
    h ^= h << 13;
    h >>>= 0;
    h ^= h >>> 17;
    h ^= h << 5;
    h >>>= 0;
    return h / 0xffffffff;
  };
  return Array.from({ length: count }, () => ({ x: next(), y: next() }));
}

export type { Measure };
