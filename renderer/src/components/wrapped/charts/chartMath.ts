// Pure data shaping for the two Wrapped chart cards (queues per month, artist race). No React, no DOM.

export interface MonthPoint {
  month: string; // YYYY-MM
  queues: number;
}
export interface RaceArtist {
  artist: string;
  imageUrl: string | null;
  ranks: (number | null)[];
  counts: number[];
}
export interface Race {
  months: string[];
  artists: RaceArtist[];
}

/** Maps a domain onto a range. A flat domain maps to the middle of the range, never NaN. */
export function linearScale(d0: number, d1: number, r0: number, r1: number): (v: number) => number {
  if (d1 === d0) return () => (r0 + r1) / 2;
  const k = (r1 - r0) / (d1 - d0);
  return (v) => r0 + (v - d0) * k;
}

/** A tidy axis ceiling and ticks (0, step, 2*step ... top) covering `max`, with about `want` ticks. */
export function niceAxis(max: number, want = 4): { top: number; ticks: number[] } {
  const m = Math.max(1, Math.ceil(max));
  const rough = m / want;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((f) => f * pow).find((s) => s >= rough) ?? 10 * pow;
  const top = Math.ceil(m / step) * step;
  const ticks: number[] = [];
  for (let t = 0; t <= top + 1e-9; t += step) ticks.push(t);
  return { top, ticks };
}

/** Percent shares of the series total (0s if the total is 0). */
export function sharesOf(values: number[]): number[] {
  const total = values.reduce((a, b) => a + b, 0);
  return values.map((v) => (total > 0 ? (v / total) * 100 : 0));
}

/** Index of the largest value (the earliest on a tie), or -1 for an empty list. */
export function peakIndex(values: number[]): number {
  let best = -1;
  values.forEach((v, i) => {
    if (best < 0 || v > values[best]) best = i;
  });
  return best;
}

/** Evenly spaced x for n points across [x0, x1]; one point sits in the middle. */
export function xPositions(n: number, x0: number, x1: number): number[] {
  if (n <= 1) return [(x0 + x1) / 2];
  return Array.from({ length: n }, (_, i) => x0 + ((x1 - x0) * i) / (n - 1));
}

export interface XY {
  x: number;
  y: number;
  i: number;
}

/** Splits a series with gaps into runs of consecutive points (a null breaks the line). */
export function runs(values: (number | null)[], xs: number[], yOf: (v: number) => number): XY[][] {
  const out: XY[][] = [];
  let cur: XY[] = [];
  values.forEach((v, i) => {
    if (v == null || !Number.isFinite(v)) {
      if (cur.length) out.push(cur);
      cur = [];
    } else cur.push({ x: xs[i], y: yOf(v), i });
  });
  if (cur.length) out.push(cur);
  return out;
}

/** SVG path for one run: "M x,y L x,y ..." with 1 decimal. */
export function linePath(run: XY[]): string {
  return run.map((p, k) => `${k ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

/** True when a chart of this series is worth showing: at least two months. */
export const hasEnoughMonths = (months: readonly unknown[] | null | undefined): boolean =>
  !!months && months.length >= 2;

/** The person's counts lined up with the office's months (matched by name; missing ones are 0). */
export function alignMonths(office: MonthPoint[], mine: MonthPoint[]): number[] {
  const by = new Map(mine.map((m) => [m.month, m.queues]));
  return office.map((o) => by.get(o.month) ?? 0);
}

/** Ranks deeper than `cap` are drawn on the bottom row, which the axis labels "cap+". */
export const clampRank = (rank: number, cap: number) => Math.min(rank, cap);

/** Rows of the table: the deepest rank any shown artist holds, at least 5, at most `cap`. */
export function rankRows(race: Race, cap = 8): number {
  let deepest = 5;
  for (const a of race.artists) for (const r of a.ranks) if (r != null && r > deepest) deepest = r;
  return Math.min(deepest, cap);
}

export interface Overtake {
  artist: string;
  /** Index into months of the month it happened. */
  at: number;
  from: number;
  to: number;
  /** An artist that was ahead before and is behind now, when there is one among the five. */
  passed: string | null;
}

/** The biggest single-month climb of any artist (both months ranked). Earliest wins a tie. Null if nobody climbed. */
export function biggestOvertake(race: Race): Overtake | null {
  let best: Overtake | null = null;
  let bestGain = 0;
  for (const a of race.artists) {
    for (let m = 1; m < race.months.length; m++) {
      const prev = a.ranks[m - 1];
      const cur = a.ranks[m];
      if (prev == null || cur == null) continue;
      const gain = prev - cur;
      if (gain > bestGain) {
        bestGain = gain;
        const passed =
          race.artists.find((b) => {
            if (b === a) return false;
            const bp = b.ranks[m - 1];
            const bc = b.ranks[m];
            return bp != null && bc != null && bp < prev && bc > cur;
          })?.artist ?? null;
        best = { artist: a.artist, at: m, from: prev, to: cur, passed };
      }
    }
  }
  return best;
}

/** Up to two capital letters for a line-end badge when there is no picture. */
export function initials(name: string): string {
  const words = name
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return Array.from(words[0]).slice(0, 2).join('').toUpperCase();
  return (Array.from(words[0])[0] + Array.from(words[words.length - 1])[0]).toUpperCase();
}

/** Shortens to `max` characters with an ellipsis. */
export function truncate(s: string, max: number): string {
  const chars = Array.from(s);
  return chars.length <= max
    ? s
    : `${chars
        .slice(0, Math.max(1, max - 1))
        .join('')
        .trimEnd()}…`;
}

/** A small deterministic wobble in [-amp, amp] for hand-drawn edges (same inputs, same wobble). */
export function wobble(i: number, k: number, amp: number): number {
  const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return (s - Math.floor(s) - 0.5) * 2 * amp;
}
