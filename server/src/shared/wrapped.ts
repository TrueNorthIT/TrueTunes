// TrueTunes Wrapped: a year-in-review of the office queue, computed from the
// queue events, the per-track lengths/explicit flags and the Queuedle scores.
// Pure, so every card is testable without Cosmos.
//
// CONTRACT (frozen for the first release; the renderer mirrors these types in
// renderer/src/types/globals.d.ts). Rules every field follows:
// - The year is a calendar year in Europe/London time: an event belongs to the
//   year its London-local date falls in.
// - Counts are queue actions ("songs queued"), not plays. Album events count as
//   a queue but are left out of track/artist/song rankings.
// - Anything that cannot be worked out is null (single values) or [] (lists),
//   never a zero pretending to be data, so the app can leave the card out.
// - Ties break by name ascending (localeCompare), then earlier timestamp.

import { splitArtists } from './aggregate';
import { londonYearBounds } from './londonYear';
import { londonSlot, type MusicEvent, type TrackMeta } from './musicStats';

export interface WrappedEvent extends MusicEvent {
  album?: string | null;
  albumId?: string | null;
  serviceId?: string | null;
  accountId?: string | null;
}

export interface WrappedScore {
  userName: string;
  total: number;
  /** ISO date or epoch ms of completion. */
  completedAt: string | number;
}

export interface WrappedOptions {
  /** Calendar year (London time). */
  year: number;
  /** A person needs this many queues in the year for a personal section. Default 10. */
  minQueues?: number;
  /** An artist counts as "introduced" from this many queues by others. Default 10. */
  introducedMin?: number;
  /** A queue twin needs at least this many shared top-10 artists. Default 3. */
  twinMinShared?: number;
  /** Cut-off, epoch ms: events at or after this instant are ignored everywhere,
   *  as if outside the year. Wrapped 2026 uses 2026-12-01T00:00 London
   *  (WRAPPED_CUTOFFS below). Omit for the whole calendar year. */
  cutoffMs?: number;
  now?: number;
}

/** The cut-off per year: queues from this instant on don't count, so the
 *  numbers are frozen once it has passed. 2026-12-01T00:00 Europe/London (GMT). */
export const WRAPPED_CUTOFFS: Readonly<Record<number, number>> = {
  2026: Date.UTC(2026, 11, 1, 0, 0, 0),
};

export interface RankedTrack {
  trackName: string;
  artist: string;
  imageUrl: string | null;
  count: number;
}

export interface RankedArtist {
  artist: string;
  imageUrl: string | null;
  count: number;
}

export interface RankedAlbum {
  album: string;
  artist: string;
  imageUrl: string | null;
  count: number;
}

export interface Introduction {
  artist: string;
  imageUrl: string | null;
  firstBy: string;
  firstAt: number;
  /** Queues of this artist this year by anyone other than firstBy. */
  othersQueues: number;
}

/** A track that can be saved to a playlist or queued: the Sonos ids it was queued with. */
export interface PlaylistTrack {
  uri: string;
  serviceId: string | null;
  accountId: string | null;
  trackName: string;
  artist: string;
  imageUrl: string | null;
  /** Times queued this year (or, for year-in-12, in its month). */
  count: number;
}

export type PlaylistId = 'office-top-100' | 'year-in-12' | 'discoveries';

/** A generated playlist offered at the end of Wrapped. Empty playlists are left out. */
export interface WrappedPlaylist {
  id: PlaylistId;
  /** office-top-100: up to 100 most-queued tracks; year-in-12: each month's most-queued track in month order (a track
   *  appears once: a repeat month takes its next best); discoveries: the most-queued track of each introduced
   *  artist (introductions as in OfficeWrapped, without the top-5 cap), up to 25, by othersQueues. */
  tracks: PlaylistTrack[];
}

/** Queue actions in one London month; months with none in the data range are included as 0. */
export interface MonthCount {
  month: string; // YYYY-MM
  queues: number;
}

/** The year's top 5 artists ranked month by month among all artists (1 = most queued that month). */
export interface ArtistRace {
  months: string[]; // YYYY-MM, every month from dataFrom to the cut-off
  artists: { artist: string; imageUrl: string | null; ranks: (number | null)[]; counts: number[] }[];
}

export interface MonthTop {
  /** YYYY-MM, London time. Only months with at least one track queue. */
  month: string;
  queues: number;
  topArtist: string | null;
}

/** Fixed rule-based labels; the app owns the copy for each id. */
export type OfficeLabelId =
  | 'friday-feeling' // busiest weekday is Friday
  | 'morning-people' // most queues before 12:00
  | 'afternoon-slump' // most queues 14:00-17:00
  | 'creatures-of-habit' // office variety < 0.25
  | 'genre-tourists' // office variety >= 0.5
  | 'steady-groove'; // none of the above
export type PersonLabelId =
  | 'loyalist' // variety < 0.3
  | 'explorer' // variety >= 0.6
  | 'all-rounder'; // in between

export interface PersonAward {
  userId: string;
  /** Award-specific figure: queue count, London hour, duration ms or percent. */
  value: number;
  track?: RankedTrack | null;
}

export interface QueuedleSummary {
  games: number;
  players: number;
  /** Best average total, among players with at least 5 games. */
  champion: { userName: string; avg: number; games: number } | null;
}

export interface QuizQuestion {
  track: RankedTrack;
  /** The person who queued this track most this year. */
  answer: string;
  /** Three distinct names including the answer, in a deterministic order. */
  choices: string[];
}

export interface OfficeWrapped {
  totalQueues: number;
  uniqueTracks: number;
  uniqueArtists: number;
  queuers: number;
  /** Sum of known lengths over track queues; null when none known. */
  airtimeMs: number | null;
  /** Share of track queues whose length is known, 0..1. */
  airtimeCoverage: number;
  firstSong: { trackName: string; artist: string; imageUrl: string | null; userId: string; timestamp: number } | null;
  topTracks: RankedTrack[]; // top 5
  topArtists: RankedArtist[]; // top 5
  topAlbums: RankedAlbum[]; // top 5
  /** Busiest weekday (0=Mon..6=Sun) and hour (0..23), London time. */
  busiest: { weekday: number; hour: number; queues: number } | null;
  months: MonthTop[];
  introductions: Introduction[]; // top 5 by othersQueues
  label: OfficeLabelId | null;
  awards: {
    earworm: PersonAward | null; // most re-queued track; userId = who queued it most
    earlyBird: PersonAward | null; // lowest median London hour, min 10 queues; value = hour
    nightOwl: PersonAward | null; // highest median London hour, min 10 queues; value = hour
    longestTrack: PersonAward | null; // value = durationMs; userId = first queuer
    shortestTrack: PersonAward | null;
    mostExplicit: PersonAward | null; // value = percent; min 10 flagged track queues
  };
  quiz: QuizQuestion[]; // up to 3
  queuedle: QueuedleSummary | null;
  /** Queues per month, for the chart over time. */
  queuesByMonth: MonthCount[];
  artistRace: ArtistRace | null;
  playlists: WrappedPlaylist[];
}

export interface PersonWrapped {
  userId: string;
  queues: number;
  trackQueues: number;
  /** Share of the office's queues, 0..1. */
  share: number;
  /** 1-based rank by queues among everyone who queued this year. */
  rank: number;
  of: number;
  topTracks: RankedTrack[]; // top 5
  topArtists: RankedArtist[]; // top 5
  mostRequeued: RankedTrack | null; // only when count >= 2
  introductions: Introduction[]; // artists this person introduced, top 5
  variety: number; // distinct artists / track queues, 0..1
  label: PersonLabelId | null;
  months: MonthTop[];
  twin: { userId: string; sharedArtists: string[] } | null;
  queuedle: { games: number; avg: number; best: number; bestDate: string; rank: number | null } | null;
  /** This person's queues per month, aligned with office.queuesByMonth (same months). */
  queuesByMonth: MonthCount[];
}

export interface WrappedResult {
  year: number;
  generatedAt: number;
  /** Earliest event in the year, so the app can say "since April". */
  dataFrom: number | null;
  /** The cut-off applied (epoch ms), or null for the whole year; the app says
   *  "up to 30 November" from it. */
  dataTo: number | null;
  office: OfficeWrapped;
  /** Only people with at least minQueues queues in the year. */
  people: PersonWrapped[];
  minQueues: number;
}

// ── Implementation ───────────────────────────────────────────────────────────────────────────────────────────

const TOP_N = 5;
const QUIZ_MAX = 3;
const QUIZ_MIN_PEOPLE = 3;
const AWARD_MIN_QUEUES = 10;
const EXPLICIT_MIN_FLAGGED = 10;
const CHAMPION_MIN_GAMES = 5;
const TWIN_TOP_ARTISTS = 10;

/** An in-year event, normalised once so the passes below stay simple. */
interface Ev {
  userId: string;
  isTrack: boolean;
  /** Identity of the track (or album): the uri, else name + artist. */
  key: string;
  uri: string | null;
  trackName: string;
  artist: string;
  /** Split credits of a track queue ([] for albums). */
  artists: string[];
  album: string | null;
  imageUrl: string | null;
  timestamp: number;
  weekday: number;
  hour: number;
  month: string;
}

const bump = <K>(m: Map<K, number>, k: K, by = 1) => m.set(k, (m.get(k) ?? 0) + by);

/** The universal tie rule: higher count first, then name ascending, then earlier timestamp. */
function byCountNameTime<T>(count: (x: T) => number, name: (x: T) => string, at: (x: T) => number) {
  return (a: T, b: T) => count(b) - count(a) || name(a).localeCompare(name(b)) || at(a) - at(b);
}

/** Highest count first, ties by name ascending, for plain name -> count maps. */
function rankNames(counts: Map<string, number>): Array<[string, number]> {
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const varietyOf = (distinctArtists: number, trackQueues: number) =>
  trackQueues > 0 ? clamp01(distinctArtists / trackQueues) : 0;

/** Lower median, so the result is always one of the observed whole hours. */
function medianOf(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) / 2)];
}

const londonDateParts = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/London',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
function londonDate(ms: number): string {
  const parts = londonDateParts.formatToParts(new Date(ms));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** A track (or album) with everything the rankings need. */
interface ItemAgg {
  key: string;
  uri: string | null;
  trackName: string;
  artist: string;
  album: string | null;
  imageUrl: string | null;
  count: number;
  firstAt: number;
  firstBy: string;
  byUser: Map<string, number>;
}

/** Distinct items ranked by count; `events` must be in time order. */
function aggregateItems(events: Ev[]): ItemAgg[] {
  const items = new Map<string, ItemAgg>();
  for (const e of events) {
    let it = items.get(e.key);
    if (!it) {
      it = {
        key: e.key,
        uri: e.uri,
        trackName: e.trackName,
        artist: e.artist,
        album: e.album,
        imageUrl: e.imageUrl,
        count: 0,
        firstAt: e.timestamp,
        firstBy: e.userId,
        byUser: new Map(),
      };
      items.set(e.key, it);
    }
    it.count += 1;
    it.imageUrl ??= e.imageUrl;
    bump(it.byUser, e.userId);
  }
  return [...items.values()].sort(
    byCountNameTime(
      (x) => x.count,
      (x) => x.trackName,
      (x) => x.firstAt
    )
  );
}

const toRankedTrack = (it: ItemAgg): RankedTrack => ({
  trackName: it.trackName,
  artist: it.artist,
  imageUrl: it.imageUrl,
  count: it.count,
});

interface ArtistAgg {
  artist: string;
  imageUrl: string | null;
  count: number;
  firstAt: number;
}

/** Artists credited by track queues (multi-artist credits split), ranked. */
function rankArtists(trackEvents: Ev[]): ArtistAgg[] {
  const map = new Map<string, ArtistAgg>();
  for (const e of trackEvents) {
    for (const a of e.artists) {
      const agg = map.get(a) ?? { artist: a, imageUrl: null, count: 0, firstAt: e.timestamp };
      agg.count += 1;
      agg.imageUrl ??= e.imageUrl;
      map.set(a, agg);
    }
  }
  return [...map.values()].sort(
    byCountNameTime(
      (x) => x.count,
      (x) => x.artist,
      (x) => x.firstAt
    )
  );
}

const toRankedArtist = (a: ArtistAgg): RankedArtist => ({ artist: a.artist, imageUrl: a.imageUrl, count: a.count });

function monthTops(trackEvents: Ev[]): MonthTop[] {
  const months = new Map<string, { queues: number; artists: Map<string, number> }>();
  for (const e of trackEvents) {
    const m = months.get(e.month) ?? { queues: 0, artists: new Map<string, number>() };
    m.queues += 1;
    e.artists.forEach((a) => bump(m.artists, a));
    months.set(e.month, m);
  }
  return [...months.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([month, m]) => ({ month, queues: m.queues, topArtist: rankNames(m.artists)[0]?.[0] ?? null }));
}

interface IntroAgg {
  artist: string;
  imageUrl: string | null;
  firstBy: string;
  firstAt: number;
  total: number;
  byUser: Map<string, number>;
}

/** Artists whose queues by others reach `min`, best first. `trackEvents` must be in time order. */
function findIntroductions(trackEvents: Ev[], min: number): Introduction[] {
  const map = new Map<string, IntroAgg>();
  for (const e of trackEvents) {
    for (const a of e.artists) {
      const agg = map.get(a) ?? {
        artist: a,
        imageUrl: null,
        firstBy: e.userId,
        firstAt: e.timestamp,
        total: 0,
        byUser: new Map(),
      };
      agg.total += 1;
      agg.imageUrl ??= e.imageUrl;
      bump(agg.byUser, e.userId);
      map.set(a, agg);
    }
  }
  return [...map.values()]
    .map((x) => ({
      artist: x.artist,
      imageUrl: x.imageUrl,
      firstBy: x.firstBy,
      firstAt: x.firstAt,
      othersQueues: x.total - (x.byUser.get(x.firstBy) ?? 0),
    }))
    .filter((x) => x.othersQueues >= min)
    .sort(
      byCountNameTime(
        (x) => x.othersQueues,
        (x) => x.artist,
        (x) => x.firstAt
      )
    );
}

/** First matching rule wins; "most" means more than half of all queues. */
function officeLabel(all: Ev[], trackQueues: number, distinctArtists: number): OfficeLabelId | null {
  if (all.length === 0) return null;
  const weekdays = new Array<number>(7).fill(0);
  let morning = 0;
  let afternoon = 0;
  for (const e of all) {
    weekdays[e.weekday] += 1;
    if (e.hour < 12) morning += 1;
    if (e.hour >= 14 && e.hour < 17) afternoon += 1;
  }
  // indexOf takes the earliest weekday on a tie.
  if (weekdays.indexOf(Math.max(...weekdays)) === 4) return 'friday-feeling';
  if (morning > all.length / 2) return 'morning-people';
  if (afternoon > all.length / 2) return 'afternoon-slump';
  if (trackQueues > 0) {
    const variety = varietyOf(distinctArtists, trackQueues);
    if (variety < 0.25) return 'creatures-of-habit';
    if (variety >= 0.5) return 'genre-tourists';
  }
  return 'steady-groove';
}

function personLabel(variety: number, trackQueues: number): PersonLabelId | null {
  if (trackQueues === 0) return null;
  if (variety < 0.3) return 'loyalist';
  if (variety >= 0.6) return 'explorer';
  return 'all-rounder';
}

/** The person with the best score (highest or lowest); ties go to the name that sorts first. */
function bestPerson(
  xs: Array<{ userId: string; value: number }>,
  higher: boolean
): { userId: string; value: number } | null {
  const sorted = [...xs].sort(
    (a, b) => (higher ? b.value - a.value : a.value - b.value) || a.userId.localeCompare(b.userId)
  );
  return sorted[0] ?? null;
}

function buildQuiz(items: ItemAgg[]): QuizQuestion[] {
  return items
    .filter((it) => it.byUser.size >= QUIZ_MIN_PEOPLE)
    .slice(0, QUIZ_MAX)
    .map((it) => {
      const ranked = rankNames(it.byUser).map(([name]) => name);
      return {
        track: toRankedTrack(it),
        answer: ranked[0],
        choices: ranked.slice(0, 3).sort((a, b) => a.localeCompare(b)),
      };
    });
}

function buildAwards(
  items: ItemAgg[],
  meta: Map<string, TrackMeta>,
  byUser: Map<string, Ev[]>
): OfficeWrapped['awards'] {
  // earworm: the most-queued track, if anyone re-queued it. userId is who queued it most.
  const top = items[0];
  const earworm: PersonAward | null =
    top && top.count >= 2 ? { userId: rankNames(top.byUser)[0][0], value: top.count, track: toRankedTrack(top) } : null;

  // earlyBird / nightOwl: median London hour of people with enough queues; needs two people to compare.
  const eligible = [...byUser.entries()]
    .filter(([, evs]) => evs.length >= AWARD_MIN_QUEUES)
    .map(([userId, evs]) => ({ userId, value: medianOf(evs.map((e) => e.hour)) }));
  const earlyBird = eligible.length >= 2 ? bestPerson(eligible, false) : null;
  const nightOwl = eligible.length >= 2 ? bestPerson(eligible, true) : null;

  // longest / shortest: distinct in-year tracks with a known length, credited to the first queuer.
  const timed = items
    .map((it) => ({ it, durationMs: it.uri ? (meta.get(it.uri)?.durationMs ?? 0) : 0 }))
    .filter((x) => x.durationMs > 0);
  const pickLength = (longest: boolean): PersonAward | null => {
    const best = [...timed].sort(
      (a, b) =>
        (longest ? b.durationMs - a.durationMs : a.durationMs - b.durationMs) ||
        a.it.trackName.localeCompare(b.it.trackName) ||
        a.it.firstAt - b.it.firstAt
    )[0];
    return best ? { userId: best.it.firstBy, value: best.durationMs, track: toRankedTrack(best.it) } : null;
  };

  // mostExplicit: highest % explicit over track queues with a known flag, for people with enough of them.
  const explicitPeople: Array<{ userId: string; value: number }> = [];
  for (const [userId, evs] of byUser) {
    let known = 0;
    let explicit = 0;
    for (const e of evs) {
      if (!e.isTrack) continue;
      const flag = e.uri ? meta.get(e.uri)?.explicit : undefined;
      if (typeof flag !== 'boolean') continue;
      known += 1;
      if (flag) explicit += 1;
    }
    if (known >= EXPLICIT_MIN_FLAGGED) explicitPeople.push({ userId, value: (explicit * 100) / known });
  }

  return {
    earworm,
    earlyBird,
    nightOwl,
    longestTrack: pickLength(true),
    shortestTrack: pickLength(false),
    mostExplicit: bestPerson(explicitPeople, true),
  };
}

interface Game {
  userName: string;
  total: number;
  at: number;
}

interface PlayerStats {
  games: number;
  avg: number;
  best: number;
  bestAt: number;
}

function summarisePlayers(games: Game[]): Map<string, PlayerStats> {
  const byPlayer = new Map<string, Game[]>();
  for (const g of games) byPlayer.set(g.userName, [...(byPlayer.get(g.userName) ?? []), g]);
  const out = new Map<string, PlayerStats>();
  for (const [name, gs] of byPlayer) {
    const best = [...gs].sort((a, b) => b.total - a.total || a.at - b.at)[0];
    out.set(name, {
      games: gs.length,
      avg: gs.reduce((sum, g) => sum + g.total, 0) / gs.length,
      best: best.total,
      bestAt: best.at,
    });
  }
  return out;
}

/** Players with enough games, best average first, ties by name ascending. */
const rankedPlayers = (players: Map<string, PlayerStats>) =>
  [...players.entries()]
    .filter(([, p]) => p.games >= CHAMPION_MIN_GAMES)
    .sort((a, b) => b[1].avg - a[1].avg || a[0].localeCompare(b[0]));

function queuedleSummary(games: Game[], players: Map<string, PlayerStats>): QueuedleSummary | null {
  if (games.length === 0) return null;
  const champ = rankedPlayers(players)[0];
  return {
    games: games.length,
    players: players.size,
    champion: champ ? { userName: champ[0], avg: champ[1].avg, games: champ[1].games } : null,
  };
}

const toMs = (value: string | number): number => (typeof value === 'number' ? value : Date.parse(value));

export function computeWrapped(
  rawEvents: WrappedEvent[],
  meta: Map<string, TrackMeta>,
  rawScores: WrappedScore[],
  opts: WrappedOptions
): WrappedResult {
  const minQueues = opts.minQueues ?? 10;
  const introducedMin = opts.introducedMin ?? 10;
  const twinMinShared = opts.twinMinShared ?? 3;
  const cutoffMs = opts.cutoffMs ?? null;

  // The window: the London calendar year, shortened by the cut-off when there is one.
  const { startMs, endMs } = londonYearBounds(opts.year);
  const upTo = cutoffMs === null ? endMs : Math.min(endMs, cutoffMs);
  const inWindow = (ms: number) => Number.isFinite(ms) && ms >= startMs && ms < upTo;

  const events: Ev[] = rawEvents
    .filter((e) => e && typeof e.userId === 'string' && e.userId.trim() && inWindow(e.timestamp))
    .map((e): Ev => {
      const isTrack = e.eventType !== 'album';
      const { weekday, hour, month } = londonSlot(e.timestamp);
      const album = e.album ?? (isTrack ? null : e.trackName);
      return {
        userId: e.userId.trim(),
        isTrack,
        key: e.uri || (isTrack ? `${e.trackName}|${e.artist}` : `${album}|${e.artist}`),
        uri: e.uri ?? null,
        trackName: e.trackName,
        artist: e.artist,
        artists: isTrack ? splitArtists(e.artist) : [],
        album,
        imageUrl: e.imageUrl ?? null,
        timestamp: e.timestamp,
        weekday,
        hour,
        month,
      };
    })
    .sort((a, b) => a.timestamp - b.timestamp);
  const trackEvents = events.filter((e) => e.isTrack);

  const byUser = new Map<string, Ev[]>();
  for (const e of events) {
    const list = byUser.get(e.userId) ?? [];
    list.push(e);
    byUser.set(e.userId, list);
  }

  // ── Office ──
  const items = aggregateItems(trackEvents);
  const artistRank = rankArtists(trackEvents);
  const albumItems = aggregateItems(events.filter((e) => !e.isTrack));

  let airtimeMs = 0;
  let timedQueues = 0;
  for (const e of trackEvents) {
    const d = e.uri ? meta.get(e.uri)?.durationMs : null;
    if (d && d > 0) {
      airtimeMs += d;
      timedQueues += 1;
    }
  }

  const slots = new Map<string, { weekday: number; hour: number; queues: number }>();
  for (const e of events) {
    const k = `${e.weekday}:${e.hour}`;
    const s = slots.get(k) ?? { weekday: e.weekday, hour: e.hour, queues: 0 };
    s.queues += 1;
    slots.set(k, s);
  }
  const busiest =
    [...slots.values()].sort((a, b) => b.queues - a.queues || a.weekday - b.weekday || a.hour - b.hour)[0] ?? null;

  // Queuedle games in the same window, matched to people by name.
  const games: Game[] = rawScores
    .map((s) => ({ userName: (s.userName ?? '').trim(), total: s.total, at: toMs(s.completedAt) }))
    .filter((g) => g.userName && Number.isFinite(g.total) && inWindow(g.at));
  const players = summarisePlayers(games);

  const first = trackEvents[0];
  const office: OfficeWrapped = {
    totalQueues: events.length,
    uniqueTracks: items.length,
    uniqueArtists: artistRank.length,
    queuers: byUser.size,
    airtimeMs: timedQueues > 0 ? airtimeMs : null,
    airtimeCoverage: trackEvents.length > 0 ? timedQueues / trackEvents.length : 0,
    firstSong: first
      ? {
          trackName: first.trackName,
          artist: first.artist,
          imageUrl: first.imageUrl,
          userId: first.userId,
          timestamp: first.timestamp,
        }
      : null,
    topTracks: items.slice(0, TOP_N).map(toRankedTrack),
    topArtists: artistRank.slice(0, TOP_N).map(toRankedArtist),
    topAlbums: albumItems.slice(0, TOP_N).map((a) => ({
      album: a.album ?? a.trackName,
      artist: a.artist,
      imageUrl: a.imageUrl,
      count: a.count,
    })),
    busiest,
    months: monthTops(trackEvents),
    introductions: findIntroductions(trackEvents, introducedMin).slice(0, TOP_N),
    label: officeLabel(events, trackEvents.length, artistRank.length),
    awards: buildAwards(items, meta, byUser),
    quiz: buildQuiz(items),
    queuedle: queuedleSummary(games, players),
  };

  // ── People ──
  const ranking = [...byUser.entries()]
    .map(([userId, evs]) => ({ userId, queues: evs.length }))
    .sort((a, b) => b.queues - a.queues || a.userId.localeCompare(b.userId));
  const rankOf = new Map(ranking.map((r, i) => [r.userId, i + 1]));
  const qualifying = ranking.filter((r) => r.queues >= minQueues).map((r) => r.userId);

  const allIntroductions = findIntroductions(trackEvents, introducedMin);
  const playerRank = new Map(rankedPlayers(players).map(([name], i) => [name, i + 1]));

  // Each qualifying person's top-10 artists, for the twin comparison.
  const ownTracks = new Map(qualifying.map((u) => [u, (byUser.get(u) ?? []).filter((e) => e.isTrack)]));
  const topSets = new Map(
    qualifying.map((u) => [
      u,
      new Set(
        rankArtists(ownTracks.get(u) ?? [])
          .slice(0, TWIN_TOP_ARTISTS)
          .map((a) => a.artist)
      ),
    ])
  );
  const othersByName = [...qualifying].sort((a, b) => a.localeCompare(b));

  const people: PersonWrapped[] = qualifying.map((userId) => {
    const own = ownTracks.get(userId) ?? [];
    const queues = byUser.get(userId)?.length ?? 0;
    const ownItems = aggregateItems(own);
    const ownArtists = rankArtists(own);
    const variety = varietyOf(ownArtists.length, own.length);

    // Twin: most shared top-10 artists; a tie goes to the name that sorts first.
    let twin: PersonWrapped['twin'] = null;
    for (const other of othersByName) {
      if (other === userId) continue;
      const shared = [...(topSets.get(userId) ?? [])].filter((a) => topSets.get(other)?.has(a));
      if (shared.length >= twinMinShared && shared.length > (twin?.sharedArtists.length ?? 0)) {
        twin = { userId: other, sharedArtists: shared.sort((a, b) => a.localeCompare(b)) };
      }
    }

    const stats = players.get(userId);
    const requeued = ownItems[0];
    return {
      userId,
      queues,
      trackQueues: own.length,
      share: events.length > 0 ? queues / events.length : 0,
      rank: rankOf.get(userId) ?? 0,
      of: ranking.length,
      topTracks: ownItems.slice(0, TOP_N).map(toRankedTrack),
      topArtists: ownArtists.slice(0, TOP_N).map(toRankedArtist),
      mostRequeued: requeued && requeued.count >= 2 ? toRankedTrack(requeued) : null,
      introductions: allIntroductions.filter((i) => i.firstBy === userId).slice(0, TOP_N),
      variety,
      label: personLabel(variety, own.length),
      months: monthTops(own),
      twin,
      queuedle: stats
        ? {
            games: stats.games,
            avg: stats.avg,
            best: stats.best,
            bestDate: londonDate(stats.bestAt),
            rank: playerRank.get(userId) ?? null,
          }
        : null,
    };
  });

  return {
    year: opts.year,
    generatedAt: opts.now ?? Date.now(),
    dataFrom: events[0]?.timestamp ?? null,
    dataTo: cutoffMs,
    office,
    people,
    minQueues,
  };
}
