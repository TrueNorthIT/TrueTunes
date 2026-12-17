// The Wrapped card contract (FROZEN). A card is declared as a CardSpec; the player (WrappedPanel) shows one at a time.
// A section builder returns only the cards that have data: "skipping an empty card" means not returning it, so the
// player never sees an empty one. Order in the array is the order shown.
//
//   office cards   -> office/buildOfficeCards.ts   : buildOfficeCards(office, ctx): CardSpec[]
//   personal cards -> personal/buildPersonalCards.ts: buildPersonalCards(me, office, ctx): CardSpec[]
//                     (me null => exactly one "not enough queues" card; the title card is NOT included, the panel adds it)
//   summary card   -> owned by the panel; it renders <DownloadButton model={...}/> from export/DownloadButton.tsx
//
// Where things live (import, don't copy):
//   primitives/CardShell.tsx      the frame every card renders inside (kicker, heading, body slot, section gradient)
//   primitives/CountUp.tsx        animated number (instant under reduced motion)
//   primitives/Burst.tsx          confetti burst; `fire` true to play
//   primitives/useReducedMotion.ts
//   primitives/stagger.ts         staggerStyle(i) for list reveals
//   primitives/format.ts          formatters: compact numbers, hours, weekday, hour-of-day, month names, duration
//   primitives/copyUtils.ts       hashSeed / pick (deterministic variant choice)
//   wrappedCopy.ts                OFFICE copy only. Personal copy goes in personal/personalCopy.ts.
//   Class names for shared look: primitives/primitives.module.css (list, row, art, bigNumber, ...)

import type { ReactNode } from 'react';

export type WrappedSection = 'office' | 'me';

/** What every card is rendered with. */
export interface CardProps {
  /** True while this card is the one on screen. Start motion (count-ups, bursts) when it becomes true. */
  active: boolean;
  /** `prefers-reduced-motion`. When true, everything must be visible and final with no motion. */
  reducedMotion: boolean;
}

/** Facts every builder may need. `seed` is the viewer's user id ('' if unknown): pass it to pick() for stable variants. */
export interface WrappedContext {
  year: number;
  /** Epoch ms of the earliest event this year, or null. Say "since April" when it is after January. */
  dataFrom: number | null;
  /** Epoch ms the data runs up to (exclusive: midnight at the start of 1 December), or null/absent. Use periodLabel(dataFrom, dataTo) in format.ts for "April to November 2026". */
  dataTo?: number | null;
  /** Queues needed for a personal section (null if unknown). */
  minQueues: number | null;
  seed: string;
}

export interface CardSpec {
  /** Unique and stable, e.g. 'office-top-tracks'. Used as React key and test id. */
  id: string;
  section: WrappedSection;
  /** Accessible name announced for the card (also the aria-live text), e.g. "Your top five tracks". */
  label: string;
  /** Pure render. Must be safe to mount repeatedly (the player remounts on every visit). */
  render: (props: CardProps) => ReactNode;
}

/** What the summary card and the PNG export both draw. Built by the panel from PersonWrapped; export reads only this. */
export interface SummaryModel {
  year: number;
  name: string;
  queues: number;
  /** Percent of the office's queues, 0 to 100; null or absent when unknown. */
  share?: number | null;
  rank: number;
  of: number;
  /** Up to 3 each. imageUrl is the raw art URL (resolve with fetchImage/getCached from lib/imageCache). */
  topTracks: { title: string; artist: string; imageUrl: string | null }[];
  topArtists: { name: string; imageUrl: string | null }[];
  labelTitle: string | null;
  labelEmoji: string | null;
  tagline: string;
  /** The period covered, e.g. "April to November 2026" (periodLabel); null if unknown. */
  period?: string | null;
}
