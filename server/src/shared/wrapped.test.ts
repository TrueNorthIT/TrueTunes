// Run: npm test (from server/) — compiles with tsc, then node:test over dist-test.
//
// TrueTunes Wrapped: tests written BEFORE `computeWrapped` exists. Every test names the requirement it proves
// ("REQ-n: ...", searchable) and the field of the result expected to deliver it. The contract and its rules are
// the comments in server/src/shared/wrapped.ts. All data is invented (surname Example, made-up tracks).
//
// Time: every fixture is written in Europe/London local time. 2026 BST (UTC+1) runs 29 March to 25 October.
// Monday 12 October 2026 is the reference week (Mon 12 ... Sun 18).
import test from 'node:test';
import assert from 'node:assert/strict';
import type { TrackMeta } from './musicStats';
import {
  computeWrapped,
  type Introduction,
  type PersonWrapped,
  type WrappedEvent,
  type WrappedOptions,
  type WrappedResult,
  type WrappedScore,
} from './wrapped';

// ── Fixture helpers ──────────────────────────────────────────────────────────────────────────────────────────

/** A moment given in UTC (use for winter dates, where London time equals UTC). */
const gmt = (year: number, month: number, day: number, hour: number, minute = 0) =>
  Date.UTC(year, month - 1, day, hour, minute);
/** A 2026 London summer-time moment: London hour `hour` is UTC `hour - 1`. */
const bst = (month: number, day: number, hour: number, minute = 0) => Date.UTC(2026, month - 1, day, hour - 1, minute);
/** A London moment on a day of October 2026 (BST). */
const oct = (day: number, hour: number, minute = 0) => bst(10, day, hour, minute);
const MON = 12;
const TUE = 13;
const WED = 14;
const THU = 15;
const FRI = 16;
/** Wednesday 13:00 London: not Friday, not before 12:00, not 14:00-17:00, so it triggers no office time label. */
const NEUTRAL = oct(WED, 13);
const MINUTE = 60_000;

const ANA = 'Ana Example';
const BEN = 'Ben Example';
const CARA = 'Cara Example';
const DEV = 'Dev Example';
const ZED = 'Zed Example';

/** Invented artists, in alphabetical order, free of digits, commas and release-type words. */
const NAMES = [
  'Aurora Fields',
  'Birch Lane',
  'Copper Owls',
  'Dune Harbour',
  'Ember Quay',
  'Fern Atlas',
  'Glass Orchard',
  'Hollow Pines',
  'Indigo Mills',
  'Juniper Row',
  'Kestrel Hill',
  'Lantern Bay',
];

const uriOf = (trackName: string) => `uri:${trackName}`;

function ev(
  userId: string,
  trackName: string,
  artist: string,
  timestamp: number,
  extra: Partial<WrappedEvent> = {}
): WrappedEvent {
  return {
    userId,
    eventType: 'track',
    uri: uriOf(trackName),
    trackName,
    artist,
    imageUrl: null,
    album: null,
    timestamp,
    ...extra,
  };
}

function albumEv(
  userId: string,
  album: string,
  artist: string,
  timestamp: number,
  extra: Partial<WrappedEvent> = {}
): WrappedEvent {
  return {
    userId,
    eventType: 'album',
    uri: `uri:album:${album}`,
    trackName: album,
    artist,
    imageUrl: null,
    album,
    timestamp,
    ...extra,
  };
}

interface ManySpec {
  artist?: string | ((i: number) => string);
  track?: string | ((i: number) => string);
  at?: (i: number) => number;
  extra?: Partial<WrappedEvent>;
}

/** `n` track queues by one person. Defaults: a distinct track each, artist NAMES[0], Wednesday 13:00 London. */
function many(userId: string, n: number, s: ManySpec = {}): WrappedEvent[] {
  return Array.from({ length: n }, (_, i) => {
    const track = typeof s.track === 'function' ? s.track(i) : (s.track ?? `${userId} track ${i}`);
    const artist = typeof s.artist === 'function' ? s.artist(i) : (s.artist ?? NAMES[0]);
    return ev(userId, track, artist, s.at ? s.at(i) : NEUTRAL + i * MINUTE, s.extra);
  });
}

/** Events for one person from [trackName, artist, count] rows, one minute apart. */
function plays(userId: string, rows: Array<[string, string, number]>, from = NEUTRAL): WrappedEvent[] {
  const out: WrappedEvent[] = [];
  for (const [track, artist, n] of rows) {
    for (let k = 0; k < n; k++) out.push(ev(userId, track, artist, from + out.length * MINUTE));
  }
  return out;
}

/** Events for one person from [artist, count] rows, each queue a different song by that artist. */
function listen(userId: string, rows: Array<[string, number]>, from = NEUTRAL): WrappedEvent[] {
  const out: WrappedEvent[] = [];
  for (const [artist, n] of rows) {
    for (let k = 0; k < n; k++) out.push(ev(userId, `${artist} song ${k}`, artist, from + out.length * MINUTE));
  }
  return out;
}

/** One track queued by several people: counts = { person: times }. */
function queuedBy(trackName: string, artist: string, counts: Record<string, number>, from = NEUTRAL): WrappedEvent[] {
  const out: WrappedEvent[] = [];
  for (const [user, n] of Object.entries(counts)) {
    for (let k = 0; k < n; k++) out.push(ev(user, trackName, artist, from + out.length * MINUTE));
  }
  return out;
}

/** Track metadata keyed by track name (the fixture uri is derived from the name). */
const metaByName = (entries: Record<string, TrackMeta>) =>
  new Map<string, TrackMeta>(Object.entries(entries).map(([name, m]) => [uriOf(name), m]));

/** Metadata for a list of events, one entry per distinct uri, chosen by the event's index. */
function metaOf(events: WrappedEvent[], f: (e: WrappedEvent, i: number) => TrackMeta): Map<string, TrackMeta> {
  return new Map<string, TrackMeta>(events.map((e, i) => [e.uri as string, f(e, i)]));
}

const score = (userName: string, total: number, completedAt: string | number = gmt(2026, 3, 3, 12)): WrappedScore => ({
  userName,
  total,
  completedAt,
});

function run(
  events: WrappedEvent[],
  opts: Partial<WrappedOptions> = {},
  meta: Map<string, TrackMeta> = new Map(),
  scores: WrappedScore[] = []
): WrappedResult {
  return computeWrapped(events, meta, scores, { year: 2026, ...opts });
}

function person(r: WrappedResult, userId: string): PersonWrapped {
  const p = r.people.find((x) => x.userId === userId);
  assert.ok(
    p,
    `Expected ${userId} to have a personal section in result.people (got ${r.people.map((x) => x.userId).join(', ') || 'nobody'})`
  );
  return p;
}

const trackNames = (xs: Array<{ trackName: string }>) => xs.map((x) => x.trackName);
const pickIntro = (xs: Introduction[]) =>
  xs.map((x) => ({ artist: x.artist, firstBy: x.firstBy, othersQueues: x.othersQueues }));

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
// REQ-1: Year filter in Europe/London time
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════

// REQ-1 "an event at 2025-12-31T23:30Z is in 2025". Given one track queue at 23:30 UTC on New Year's Eve 2025
// (London is on GMT in winter, so it is still 2025), computing year 2025 counts it.
// Code path: computeWrapped(...).office.totalQueues and .dataFrom.
test('REQ-1: an event at 2025-12-31T23:30Z is counted in 2025', () => {
  const t = gmt(2025, 12, 31, 23, 30);
  const r = run([ev(ANA, 'Late Song', NAMES[0], t)], { year: 2025 });
  assert.equal(r.office.totalQueues, 1, 'Expected the 2025-12-31T23:30Z queue to count towards 2025');
  assert.equal(r.dataFrom, t, 'Expected dataFrom to be that event timestamp for year 2025');
});

// REQ-1 "events outside the year are ignored everywhere". Given a 2025-12-31T23:30Z event and one at
// 2026-01-01T00:00Z, computing 2026 uses only the second; 1 January 00:00 London is the first instant of 2026.
// Code path: computeWrapped(...).office.totalQueues and .dataFrom.
test('REQ-1: computing 2026 starts at 2026-01-01T00:00 London and leaves out 2025-12-31T23:30Z', () => {
  const first = gmt(2026, 1, 1, 0, 0);
  const r = run([
    ev(ANA, 'Old Year Song', NAMES[0], gmt(2025, 12, 31, 23, 30)),
    ev(BEN, 'New Year Song', NAMES[1], first),
  ]);
  assert.equal(r.office.totalQueues, 1, 'Expected only the 2026-01-01T00:00Z queue to count towards 2026');
  assert.equal(r.dataFrom, first, 'Expected dataFrom to be 2026-01-01T00:00Z, the earliest in-year timestamp');
});

// REQ-1 "2026-12-31T23:59 London is 2026". Given a queue at 23:59 on 31 December 2026 and one at 2027-01-01T00:00Z,
// computing 2026 counts only the first.
// Code path: computeWrapped(...).office.totalQueues and .dataFrom.
test('REQ-1: 2026-12-31T23:59 London is in 2026 and 2027-01-01T00:00 is not', () => {
  const last = gmt(2026, 12, 31, 23, 59);
  const r = run([ev(ANA, 'Last Song', NAMES[0], last), ev(BEN, 'Next Year Song', NAMES[1], gmt(2027, 1, 1, 0, 0))]);
  assert.equal(r.office.totalQueues, 1, 'Expected only the 2026-12-31T23:59 queue to count towards 2026');
  assert.equal(r.dataFrom, last, 'Expected dataFrom to be the 23:59 event');
});

// REQ-1 "2026-06-30T23:30Z is in July (BST)". Given a track queue at 23:30 UTC on 30 June 2026 (00:30 on 1 July in
// London), the months list has a July entry and no June entry.
// Code path: computeWrapped(...).office.months.
test('REQ-1: an event at 2026-06-30T23:30Z is in July (BST), not June', () => {
  const r = run([ev(ANA, 'Midnight Song', NAMES[0], gmt(2026, 6, 30, 23, 30))]);
  assert.deepEqual(
    r.office.months.map((m) => m.month),
    ['2026-07'],
    'Expected the queue to be filed under 2026-07 (London local time), not 2026-06 (UTC)'
  );
});

// REQ-1 "events outside the year are ignored everywhere". Given 2025 and 2027 events plus twelve 2026 queues by
// Ana, and a person (Zed) who queued twelve times in 2025 only, every office figure and the people list reflect
// 2026 alone.
// Code path: computeWrapped(...) office totals, firstSong, people.
test('REQ-1: events outside the year affect no figure', () => {
  const inYear = many(ANA, 12, { at: (i) => oct(WED, 9, i) });
  const outside = [
    ...many(ZED, 12, { at: (i) => gmt(2025, 5, 1, 12, i) }),
    ev(BEN, 'Next Year Song', NAMES[3], gmt(2027, 1, 1, 0, 0)),
    ev(BEN, 'Last Year Song', NAMES[2], gmt(2025, 12, 31, 23, 59)),
  ];
  const r = run([...outside, ...inYear]);
  assert.equal(r.office.totalQueues, 12, 'Expected totalQueues to count only the twelve 2026 queues');
  assert.equal(r.office.uniqueTracks, 12, 'Expected uniqueTracks to count only 2026 tracks');
  assert.equal(r.office.uniqueArtists, 1, 'Expected uniqueArtists to count only the 2026 artist');
  assert.equal(r.office.queuers, 1, 'Expected only Ana to count as a 2026 queuer');
  assert.equal(r.office.firstSong?.userId, ANA, 'Expected firstSong to come from 2026');
  assert.deepEqual(
    r.people.map((p) => p.userId),
    [ANA],
    'Expected only Ana (12 queues in 2026) in people; Zed has none in 2026'
  );
});

// REQ-1 "dataFrom = earliest in-year timestamp". Given an in-year album queue earlier than any track queue, passed
// out of order alongside a 2025 event, dataFrom is the album queue's timestamp.
// Code path: computeWrapped(...).dataFrom.
test('REQ-1: dataFrom is the earliest in-year timestamp of any event', () => {
  const earliest = oct(MON, 9);
  const r = run([
    ev(BEN, 'Later Song', NAMES[1], oct(TUE, 9)),
    albumEv(ANA, 'Early Album', NAMES[0], earliest),
    ev(ZED, 'Last Year Song', NAMES[2], gmt(2025, 3, 1, 9)),
  ]);
  assert.equal(r.dataFrom, earliest, 'Expected dataFrom to be the in-year album queue, ignoring the 2025 event');
});

// REQ-1 "dataFrom ... null when none". Given only events from other years, dataFrom is null.
// Code path: computeWrapped(...).dataFrom.
test('REQ-1: dataFrom is null when no event falls in the year', () => {
  const r = run([
    ev(ANA, 'Old Song', NAMES[0], gmt(2025, 6, 1, 12)),
    ev(BEN, 'Future Song', NAMES[1], gmt(2027, 6, 1, 12)),
  ]);
  assert.equal(r.dataFrom, null, 'Expected dataFrom to be null when there are no in-year events');
});

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
// REQ-3: Office totals
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════

// REQ-3 "totalQueues (all queue actions incl. album)". Given a track queue, an album queue and a legacy event with
// eventType null (a track), totalQueues is 3.
// Code path: computeWrapped(...).office.totalQueues.
test('REQ-3: totalQueues counts track, album and untyped queue actions', () => {
  const r = run([
    ev(ANA, 'Song One', NAMES[0], NEUTRAL),
    albumEv(BEN, 'Album One', NAMES[1], NEUTRAL + MINUTE),
    ev(CARA, 'Song Two', NAMES[2], NEUTRAL + 2 * MINUTE, { eventType: null }),
  ]);
  assert.equal(r.office.totalQueues, 3, 'Expected all three queue actions, album included, to be counted');
});

// REQ-3 "uniqueTracks". Given five track queues of three different tracks (one being an untyped legacy event) and
// an album queue, uniqueTracks is 3.
// Code path: computeWrapped(...).office.uniqueTracks.
test('REQ-3: uniqueTracks counts distinct tracks queued, not queues or albums', () => {
  const r = run([
    ev(ANA, 'Song One', NAMES[0], NEUTRAL),
    ev(BEN, 'Song One', NAMES[0], NEUTRAL + MINUTE),
    ev(ANA, 'Song Two', NAMES[1], NEUTRAL + 2 * MINUTE),
    ev(CARA, 'Song Three', NAMES[2], NEUTRAL + 3 * MINUTE, { eventType: null }),
    ev(CARA, 'Song Three', NAMES[2], NEUTRAL + 4 * MINUTE, { eventType: null }),
    albumEv(DEV, 'Album One', NAMES[3], NEUTRAL + 5 * MINUTE),
  ]);
  assert.equal(r.office.uniqueTracks, 3, 'Expected 3 distinct tracks (album queues are not tracks)');
});

// REQ-3 "uniqueArtists (split multi-artists)". Given "Aurora Fields, Birch Lane", "Birch Lane" and "Copper Owls",
// uniqueArtists is 3.
// Code path: computeWrapped(...).office.uniqueArtists.
test('REQ-3: uniqueArtists splits multi-artist credits and counts each artist once', () => {
  const r = run([
    ev(ANA, 'Duet', 'Aurora Fields, Birch Lane', NEUTRAL),
    ev(BEN, 'Solo', 'Birch Lane', NEUTRAL + MINUTE),
    ev(CARA, 'Other', 'Copper Owls', NEUTRAL + 2 * MINUTE),
  ]);
  assert.equal(r.office.uniqueArtists, 3, 'Expected Aurora Fields, Birch Lane and Copper Owls = 3 artists');
});

// REQ-3 "queuers". Given Ana twice, Ben once and Cara with an album queue only, queuers is 3.
// Code path: computeWrapped(...).office.queuers.
test('REQ-3: queuers counts each distinct person who queued in the year', () => {
  const r = run([
    ev(ANA, 'Song One', NAMES[0], NEUTRAL),
    ev(ANA, 'Song Two', NAMES[1], NEUTRAL + MINUTE),
    ev(BEN, 'Song Three', NAMES[2], NEUTRAL + 2 * MINUTE),
    albumEv(CARA, 'Album One', NAMES[3], NEUTRAL + 3 * MINUTE),
  ]);
  assert.equal(r.office.queuers, 3, 'Expected Ana, Ben and Cara = 3 queuers');
});

// REQ-3 "airtimeMs = sum of known durations over track queues". Given a 180000 ms track queued twice, a 200000 ms
// track once and a track of unknown length, airtime is 180000*2 + 200000 = 560000.
// Code path: computeWrapped(meta).office.airtimeMs.
test('REQ-3: airtimeMs sums the known duration of every track queue, repeats included', () => {
  const r = run(
    [
      ev(ANA, 'Known A', NAMES[0], NEUTRAL),
      ev(BEN, 'Known A', NAMES[0], NEUTRAL + MINUTE),
      ev(ANA, 'Known B', NAMES[1], NEUTRAL + 2 * MINUTE),
      ev(ANA, 'Unknown', NAMES[2], NEUTRAL + 3 * MINUTE),
    ],
    {},
    metaByName({ 'Known A': { durationMs: 180_000 }, 'Known B': { durationMs: 200_000 } })
  );
  assert.equal(
    r.office.airtimeMs,
    560_000,
    'Expected 180000 twice plus 200000 = 560000 ms; unknown length adds nothing'
  );
});

// REQ-3 "airtimeMs ... over track queues". Given a track of 100000 ms and an album queue whose uri also has a
// duration in meta, airtime counts the track only.
// Code path: computeWrapped(meta).office.airtimeMs.
test('REQ-3: airtimeMs sums track queues only, not album queues', () => {
  const album = albumEv(BEN, 'Long Album', NAMES[1], NEUTRAL + MINUTE);
  const meta = metaByName({ 'Short Track': { durationMs: 100_000 } });
  meta.set(album.uri as string, { durationMs: 3_000_000 });
  const r = run([ev(ANA, 'Short Track', NAMES[0], NEUTRAL), album], {}, meta);
  assert.equal(r.office.airtimeMs, 100_000, 'Expected 100000 ms: the album queue must not add airtime');
});

// REQ-3 "airtimeMs ... null when none known". Given track queues with no metadata, or with a null duration,
// airtimeMs is null (not 0).
// Code path: computeWrapped(meta).office.airtimeMs.
test('REQ-3: airtimeMs is null when no track length is known', () => {
  const r = run(
    [ev(ANA, 'Song One', NAMES[0], NEUTRAL), ev(BEN, 'Song Two', NAMES[1], NEUTRAL + MINUTE)],
    {},
    metaByName({ 'Song Two': { durationMs: null, explicit: true } })
  );
  assert.equal(r.office.airtimeMs, null, 'Expected airtimeMs to be null, not 0, when no length is known');
});

// REQ-3 "airtimeCoverage". Given four track queues of which three have a known length, plus an album queue,
// coverage is 3/4 = 0.75 (share of TRACK queues with a known length).
// Code path: computeWrapped(meta).office.airtimeCoverage.
test('REQ-3: airtimeCoverage is the share of track queues whose length is known', () => {
  const r = run(
    [
      ev(ANA, 'Known A', NAMES[0], NEUTRAL),
      ev(ANA, 'Known A', NAMES[0], NEUTRAL + MINUTE),
      ev(BEN, 'Known B', NAMES[1], NEUTRAL + 2 * MINUTE),
      ev(BEN, 'Unknown', NAMES[2], NEUTRAL + 3 * MINUTE),
      albumEv(CARA, 'Album One', NAMES[3], NEUTRAL + 4 * MINUTE),
    ],
    {},
    metaByName({ 'Known A': { durationMs: 1000 }, 'Known B': { durationMs: 2000 } })
  );
  assert.equal(r.office.airtimeCoverage, 0.75, 'Expected 3 of 4 track queues to have a known length = 0.75');
});

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
// REQ-4: First song
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════

// REQ-4 "firstSong = earliest in-year track queue with its userId". Given events passed out of order and an earlier
// 2025 queue, firstSong is the earliest 2026 track queue with its track, artist, image, queuer and timestamp.
// Code path: computeWrapped(...).office.firstSong.
test('REQ-4: firstSong is the earliest in-year track queue, with who queued it', () => {
  const opener = oct(MON, 10);
  const r = run([
    ev(ANA, 'Second Song', NAMES[0], oct(TUE, 9)),
    ev(BEN, 'Opening Song', NAMES[1], opener, { imageUrl: 'img:opening' }),
    ev(ZED, 'Last Year Song', NAMES[2], gmt(2025, 12, 30, 9)),
  ]);
  assert.deepEqual(
    r.office.firstSong,
    { trackName: 'Opening Song', artist: NAMES[1], imageUrl: 'img:opening', userId: BEN, timestamp: opener },
    "Expected firstSong to be Ben's 2026 opener, with all fields filled from that event"
  );
});

// REQ-4 "earliest in-year track queue". Given an album queued before any track, the first song is the earliest
// track queue, not the album.
// Code path: computeWrapped(...).office.firstSong.
test('REQ-4: firstSong skips an album queued earlier and is the earliest track queue', () => {
  const r = run([albumEv(ANA, 'Early Album', NAMES[0], oct(MON, 9)), ev(BEN, 'First Track', NAMES[1], oct(MON, 10))]);
  assert.equal(
    r.office.firstSong?.trackName,
    'First Track',
    'Expected the first track queue, not the earlier album queue'
  );
  assert.equal(r.office.firstSong?.userId, BEN, "Expected firstSong.userId to be the track's queuer");
});

// REQ-4 (with the contract rule "anything that cannot be worked out is null"). Given only album queues, firstSong
// is null.
// Code path: computeWrapped(...).office.firstSong.
test('REQ-4: firstSong is null when only albums were queued', () => {
  const r = run([albumEv(ANA, 'Only Album', NAMES[0], oct(MON, 9))]);
  assert.equal(r.office.firstSong, null, 'Expected firstSong to be null when there is no track queue');
});

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
// REQ-5: Top tracks, artists and albums
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════

// REQ-5 "topTracks top 5 by count". Given six tracks queued 6,5,4,3,2,1 times (named so alphabetical order is the
// reverse of count order), the top five are listed by count descending with artist, image and count.
// Code path: computeWrapped(...).office.topTracks.
test('REQ-5: topTracks lists the five most-queued tracks by count', () => {
  const rows: Array<[string, string, number]> = [
    ['Song F', NAMES[5], 6],
    ['Song E', NAMES[4], 5],
    ['Song D', NAMES[3], 4],
    ['Song C', NAMES[2], 3],
    ['Song B', NAMES[1], 2],
    ['Song A', NAMES[0], 1],
  ];
  const events = plays(ANA, rows).map((e) => ({ ...e, imageUrl: `img:${e.trackName}` }));
  const r = run(events);
  assert.deepEqual(
    r.office.topTracks.map((t) => [t.trackName, t.count]),
    [
      ['Song F', 6],
      ['Song E', 5],
      ['Song D', 4],
      ['Song C', 3],
      ['Song B', 2],
    ],
    'Expected exactly the top five tracks, most-queued first, with queue counts'
  );
  assert.equal(r.office.topTracks[0].artist, NAMES[5], 'Expected the top track to carry its artist');
  assert.equal(r.office.topTracks[0].imageUrl, 'img:Song F', 'Expected the top track to carry its image');
});

// REQ-5 "ties by name ascending". Given Zulu, Alpha and Mike each queued twice (Zulu earliest) and Big queued three
// times, ties are ordered by track name ascending, not by time.
// Code path: computeWrapped(...).office.topTracks.
test('REQ-5: topTracks breaks ties by track name ascending', () => {
  const r = run(
    plays(ANA, [
      ['Zulu Song', NAMES[0], 2],
      ['Alpha Song', NAMES[1], 2],
      ['Mike Song', NAMES[2], 2],
      ['Big Song', NAMES[3], 3],
    ])
  );
  assert.deepEqual(
    trackNames(r.office.topTracks),
    ['Big Song', 'Alpha Song', 'Mike Song', 'Zulu Song'],
    'Expected Big first, then the 2-queue tie in name order Alpha, Mike, Zulu'
  );
});

// REQ-5 "topTracks ... by count" is office-wide. Given Ana queuing a track twice and Ben three times, the office
// count for it is 5.
// Code path: computeWrapped(...).office.topTracks[0].count.
test('REQ-5: topTracks counts a track across all people', () => {
  const r = run([
    ...plays(ANA, [['Shared Song', NAMES[0], 2]]),
    ...plays(BEN, [['Shared Song', NAMES[0], 3]], NEUTRAL + 10 * MINUTE),
  ]);
  assert.equal(r.office.topTracks[0].count, 5, 'Expected 2 + 3 = 5 queues for the shared track');
});

// REQ-5 "topArtists top 6 by count". Given seven artists queued 7,6,5,4,3,2,1 times (reverse alphabetical), the top
// six are listed by count descending.
// Code path: computeWrapped(...).office.topArtists.
test('REQ-5: topArtists lists the six most-queued artists by count', () => {
  const rows: Array<[string, number]> = [
    [NAMES[6], 7],
    [NAMES[5], 6],
    [NAMES[4], 5],
    [NAMES[3], 4],
    [NAMES[2], 3],
    [NAMES[1], 2],
    [NAMES[0], 1],
  ];
  const r = run(listen(ANA, rows));
  assert.deepEqual(
    r.office.topArtists.map((a) => [a.artist, a.count]),
    [
      [NAMES[6], 7],
      [NAMES[5], 6],
      [NAMES[4], 5],
      [NAMES[3], 4],
      [NAMES[2], 3],
      [NAMES[1], 2],
    ],
    'Expected the top six artists, most-queued first, with counts'
  );
});

// REQ-5 "ties by name ascending". Given Copper Owls and Aurora Fields tied on 2 and Fern Atlas on 3, the tie is
// listed Aurora Fields then Copper Owls.
// Code path: computeWrapped(...).office.topArtists.
test('REQ-5: topArtists breaks ties by artist name ascending', () => {
  const r = run(
    listen(ANA, [
      ['Copper Owls', 2],
      ['Aurora Fields', 2],
      ['Fern Atlas', 3],
    ])
  );
  assert.deepEqual(
    r.office.topArtists.map((a) => a.artist),
    ['Fern Atlas', 'Aurora Fields', 'Copper Owls'],
    'Expected Fern Atlas first, then the tie in name order'
  );
});

// REQ-5 (artists "A, B" credit each artist; see splitArtists). Given a duet by "Aurora Fields, Birch Lane" queued
// 3 times and a Birch Lane solo twice, Birch Lane has 5 and Aurora Fields 3.
// Code path: computeWrapped(...).office.topArtists.
test('REQ-5: topArtists credits every artist of a multi-artist track', () => {
  const r = run(
    plays(ANA, [
      ['Duet', 'Aurora Fields, Birch Lane', 3],
      ['Solo', 'Birch Lane', 2],
    ])
  );
  assert.deepEqual(
    r.office.topArtists.map((a) => [a.artist, a.count]),
    [
      ['Birch Lane', 5],
      ['Aurora Fields', 3],
    ],
    'Expected the duet to count for both artists'
  );
});

// REQ-5 "topAlbums top 5 by count". Given album queues for six albums (6,5,4,3,2,1 times), the top five are listed
// by count with the album, its artist, image and count.
// Code path: computeWrapped(...).office.topAlbums.
test('REQ-5: topAlbums lists the five most-queued albums by count', () => {
  const events: WrappedEvent[] = [];
  const names = ['Album A', 'Album B', 'Album C', 'Album D', 'Album E', 'Album F'];
  names.forEach((name, i) => {
    for (let k = 0; k <= i; k++) {
      events.push(albumEv(ANA, name, NAMES[i], NEUTRAL + events.length * MINUTE, { imageUrl: `img:${name}` }));
    }
  });
  const r = run(events);
  assert.deepEqual(
    r.office.topAlbums.map((a) => [a.album, a.count]),
    [
      ['Album F', 6],
      ['Album E', 5],
      ['Album D', 4],
      ['Album C', 3],
      ['Album B', 2],
    ],
    'Expected the five most-queued albums, most-queued first'
  );
  assert.deepEqual(
    [r.office.topAlbums[0].artist, r.office.topAlbums[0].imageUrl],
    [NAMES[5], 'img:Album F'],
    'Expected the top album to carry its artist and image'
  );
});

// REQ-5 "ties by name ascending". Given Zebra Album and Apple Album each queued twice, Apple comes first.
// Code path: computeWrapped(...).office.topAlbums.
test('REQ-5: topAlbums breaks ties by album name ascending', () => {
  const r = run([
    albumEv(ANA, 'Zebra Album', NAMES[0], NEUTRAL),
    albumEv(ANA, 'Zebra Album', NAMES[0], NEUTRAL + MINUTE),
    albumEv(BEN, 'Apple Album', NAMES[1], NEUTRAL + 2 * MINUTE),
    albumEv(BEN, 'Apple Album', NAMES[1], NEUTRAL + 3 * MINUTE),
  ]);
  assert.deepEqual(
    r.office.topAlbums.map((a) => a.album),
    ['Apple Album', 'Zebra Album'],
    'Expected the 2-queue tie in album-name order'
  );
});

// REQ-5 "album events excluded from tracks/artists". Given two Aurora Fields track queues and five queues of an
// album by Hollow Pines, the track and artist rankings reflect the track queues only.
// Code path: computeWrapped(...).office.topTracks / topArtists.
test('REQ-5: topTracks and topArtists are built from track queues only', () => {
  const events = [
    ...plays(ANA, [['Real Song', NAMES[0], 2]]),
    ...Array.from({ length: 5 }, (_, i) => albumEv(BEN, 'Pine Songs', NAMES[7], NEUTRAL + (10 + i) * MINUTE)),
  ];
  const r = run(events);
  assert.deepEqual(trackNames(r.office.topTracks), ['Real Song'], 'Expected only the real track in topTracks');
  assert.deepEqual(
    r.office.topArtists.map((a) => [a.artist, a.count]),
    [[NAMES[0], 2]],
    'Expected only the track artist in topArtists; the album queues must not add Hollow Pines'
  );
});

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
// REQ-6: Busiest weekday and hour (London time)
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════

// REQ-6 "busiest weekday (0=Mon) and hour in London time". Given four queues on Wednesday 09:xx and one each on
// Monday 11:00, Tuesday 14:00 and Thursday 16:00 (no other event shares a weekday or hour with the busy slot), the
// busiest slot is Wednesday (2), hour 9, with 4 queues.
// Code path: computeWrapped(...).office.busiest.
test('REQ-6: busiest reports the weekday (0=Monday), hour and queue count of the busiest time', () => {
  const r = run([
    ev(ANA, 'W1', NAMES[0], oct(WED, 9, 0)),
    ev(ANA, 'W2', NAMES[0], oct(WED, 9, 10)),
    ev(BEN, 'W3', NAMES[0], oct(WED, 9, 20)),
    ev(BEN, 'W4', NAMES[0], oct(WED, 9, 30)),
    ev(CARA, 'M1', NAMES[1], oct(MON, 11)),
    ev(CARA, 'T1', NAMES[1], oct(TUE, 14)),
    ev(DEV, 'H1', NAMES[1], oct(THU, 16)),
  ]);
  assert.deepEqual(
    r.office.busiest,
    { weekday: 2, hour: 9, queues: 4 },
    'Expected Wednesday (2) at 09:00 with 4 queues'
  );
});

// REQ-6 "in London time". Given one queue at 23:30 UTC on Sunday 11 October 2026 (00:30 BST on Monday 12th), the
// busiest weekday is Monday (0) and hour 0, not Sunday 23.
// Code path: computeWrapped(...).office.busiest.
test('REQ-6: busiest uses London local time across midnight in summer time', () => {
  const r = run([ev(ANA, 'Midnight Song', NAMES[0], gmt(2026, 10, 11, 23, 30))]);
  assert.deepEqual(
    r.office.busiest,
    { weekday: 0, hour: 0, queues: 1 },
    'Expected Monday 00:xx London, not Sunday 23:xx UTC'
  );
});

// REQ-6 "in London time" in winter. Given one queue at 17:00 UTC on Tuesday 6 January 2026 (GMT), the busiest slot
// is Tuesday (1), hour 17.
// Code path: computeWrapped(...).office.busiest.
test('REQ-6: busiest uses unshifted time in winter (GMT)', () => {
  const r = run([ev(ANA, 'Winter Song', NAMES[0], gmt(2026, 1, 6, 17, 0))]);
  assert.deepEqual(r.office.busiest, { weekday: 1, hour: 17, queues: 1 }, 'Expected Tuesday (1) at 17:00 in GMT');
});

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
// REQ-7: Office months
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════

// REQ-7 "one entry per month with track queues, ascending". Given track queues in June, January and March (passed
// out of order, nothing in February), months lists 2026-01, 2026-03, 2026-06 with their queue counts.
// Code path: computeWrapped(...).office.months.
test('REQ-7: months has one ascending entry per month that has track queues', () => {
  const r = run([
    ev(ANA, 'Jun 1', NAMES[0], bst(6, 10, 12)),
    ev(ANA, 'Jun 2', NAMES[0], bst(6, 11, 12)),
    ev(BEN, 'Jan 1', NAMES[1], gmt(2026, 1, 15, 12)),
    ev(BEN, 'Jan 2', NAMES[1], gmt(2026, 1, 16, 12)),
    ev(BEN, 'Jan 3', NAMES[1], gmt(2026, 1, 17, 12)),
    ev(CARA, 'Mar 1', NAMES[2], gmt(2026, 3, 10, 12)),
  ]);
  assert.deepEqual(
    r.office.months.map((m) => [m.month, m.queues]),
    [
      ['2026-01', 3],
      ['2026-03', 1],
      ['2026-06', 2],
    ],
    'Expected January (3), March (1) and June (2) in ascending order, with no February entry'
  );
});

// REQ-7 "months ... with track queues". Given a track queue in January and only an album queue in May, there is no
// May entry.
// Code path: computeWrapped(...).office.months.
test('REQ-7: months lists only months with track queues, so an album-only month has no entry', () => {
  const r = run([
    ev(ANA, 'Jan Song', NAMES[0], gmt(2026, 1, 15, 12)),
    albumEv(BEN, 'May Album', NAMES[1], bst(5, 10, 12)),
  ]);
  assert.deepEqual(
    r.office.months.map((m) => m.month),
    ['2026-01'],
    'Expected only 2026-01: the May month had no track queue'
  );
});

// REQ-7 "with topArtist". Given January queues of Aurora Fields x2 and Birch Lane x1, and a June pair tied between
// Copper Owls and Birch Lane (tie: name ascending), the month top artists are Aurora Fields and Birch Lane.
// Code path: computeWrapped(...).office.months[].topArtist.
test('REQ-7: each month names its most-queued artist, ties by name ascending', () => {
  const r = run([
    ev(ANA, 'Jan 1', NAMES[0], gmt(2026, 1, 15, 12)),
    ev(ANA, 'Jan 2', NAMES[0], gmt(2026, 1, 16, 12)),
    ev(BEN, 'Jan 3', NAMES[1], gmt(2026, 1, 17, 12)),
    ev(BEN, 'Jun 1', NAMES[2], bst(6, 10, 12)),
    ev(CARA, 'Jun 2', NAMES[1], bst(6, 11, 12)),
  ]);
  assert.deepEqual(
    r.office.months.map((m) => [m.month, m.topArtist]),
    [
      ['2026-01', 'Aurora Fields'],
      ['2026-06', 'Birch Lane'],
    ],
    'Expected January -> Aurora Fields (2 queues) and June -> Birch Lane (1-1 tie, name ascending)'
  );
});

// REQ-7 "topArtist" credits each artist of a multi-artist track. Given one duet "Copper Owls, Dune Harbour" and one
// Dune Harbour solo in a month, Dune Harbour (2) is the top artist.
// Code path: computeWrapped(...).office.months[].topArtist.
test("REQ-7: a month's topArtist counts every artist of a multi-artist track", () => {
  const r = run([
    ev(ANA, 'Duet', 'Copper Owls, Dune Harbour', gmt(2026, 2, 10, 12)),
    ev(BEN, 'Solo', 'Dune Harbour', gmt(2026, 2, 11, 12)),
  ]);
  assert.equal(r.office.months[0]?.topArtist, 'Dune Harbour', 'Expected Dune Harbour (2 credits) over Copper Owls (1)');
});

// REQ-7 "topArtist" is nullable. Given a month whose only track has no artist, the entry exists with topArtist null.
// Code path: computeWrapped(...).office.months[].topArtist.
test('REQ-7: a month with no artist information has a null topArtist', () => {
  const r = run([ev(ANA, 'Mystery Song', '', gmt(2026, 2, 10, 12))]);
  assert.deepEqual(
    r.office.months.map((m) => [m.month, m.queues, m.topArtist]),
    [['2026-02', 1, null]],
    'Expected the month to exist with topArtist null when no artist is known'
  );
});

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
// REQ-8 / REQ-16: Introductions
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════

/** Ana is first to queue NAMES[0] (with a shared image) and Ben then queues it `others` times. */
function introEvents(others: number): WrappedEvent[] {
  return [
    ev(ANA, 'Opener', NAMES[0], oct(MON, 9), { imageUrl: 'img:aurora' }),
    ...many(BEN, others, { artist: NAMES[0], at: (i) => oct(TUE, 9, i), extra: { imageUrl: 'img:aurora' } }),
  ];
}

// REQ-8 "first in-year queuer of an artist ... othersQueues >= introducedMin (default 10)". Given Ana first queuing
// Aurora Fields and Ben queuing it ten more times, the office has that introduction with its details.
// Code path: computeWrapped(...).office.introductions.
test('REQ-8: an artist is introduced by their first queuer once others have queued them 10 times', () => {
  const r = run(introEvents(10));
  assert.equal(r.office.introductions.length, 1, 'Expected exactly one introduction (othersQueues is 10)');
  const [intro] = r.office.introductions;
  assert.deepEqual(
    {
      artist: intro.artist,
      firstBy: intro.firstBy,
      firstAt: intro.firstAt,
      othersQueues: intro.othersQueues,
      imageUrl: intro.imageUrl,
    },
    { artist: NAMES[0], firstBy: ANA, firstAt: oct(MON, 9), othersQueues: 10, imageUrl: 'img:aurora' },
    'Expected Ana to have introduced Aurora Fields at her first queue, with 10 queues by others'
  );
});

// REQ-8 "included only when othersQueues >= introducedMin". Given Ben queuing the artist only nine times, nothing is
// introduced at the default minimum of 10.
// Code path: computeWrapped(...).office.introductions.
test('REQ-8: an artist with 9 queues by others is not introduced at the default minimum', () => {
  const r = run(introEvents(9));
  assert.deepEqual(r.office.introductions, [], 'Expected no introductions when othersQueues (9) is below 10');
});

// REQ-8 "othersQueues = that artist's in-year queues by others". Given Ana queuing the artist 3 times in all (first
// included) and Ben 10 times, othersQueues is 10, not 13.
// Code path: computeWrapped(...).office.introductions[].othersQueues.
test("REQ-8: othersQueues does not count the introducer's own queues", () => {
  const r = run([
    ...many(ANA, 3, { artist: NAMES[0], at: (i) => oct(MON, 9, i) }),
    ...many(BEN, 10, { artist: NAMES[0], at: (i) => oct(TUE, 9, i) }),
  ]);
  assert.deepEqual(
    pickIntro(r.office.introductions),
    [{ artist: NAMES[0], firstBy: ANA, othersQueues: 10 }],
    'Expected othersQueues of exactly 10 (Ben only)'
  );
});

// REQ-8 "first in-year queuer". Given Cara queuing the artist in 2025, Ben first in 2026 and Ana 10 times after,
// Ben is the introducer and the 2025 queue is not counted.
// Code path: computeWrapped(...).office.introductions.
test('REQ-8: the introducer is the first queuer within the year', () => {
  const r = run([
    ev(CARA, 'Old Song', NAMES[0], gmt(2025, 5, 1, 12)),
    ev(BEN, 'First 2026 Song', NAMES[0], oct(MON, 9)),
    ...many(ANA, 10, { artist: NAMES[0], at: (i) => oct(TUE, 9, i) }),
  ]);
  assert.deepEqual(
    pickIntro(r.office.introductions),
    [{ artist: NAMES[0], firstBy: BEN, othersQueues: 10 }],
    "Expected Ben as introducer with Ana's 10 queues; Cara's 2025 queue is out of year"
  );
});

// REQ-8 "introducedMin" option. Given three queues by others and introducedMin 3, the artist is introduced.
// Code path: computeWrapped(opts.introducedMin).office.introductions.
test('REQ-8: introducedMin lowers the number of queues by others needed', () => {
  const r = run(introEvents(3), { introducedMin: 3 });
  assert.deepEqual(
    pickIntro(r.office.introductions),
    [{ artist: NAMES[0], firstBy: ANA, othersQueues: 3 }],
    'Expected an introduction with introducedMin 3'
  );
});

// REQ-8 "a multi-artist track introduces each artist" (artists are split as elsewhere). Given Ana first queuing
// "Aurora Fields, Birch Lane" and Ben then queuing Birch Lane 3 times and Aurora Fields 2 times (introducedMin 2),
// both artists are introduced by Ana, ordered by othersQueues.
// Code path: computeWrapped(...).office.introductions.
test('REQ-8: a multi-artist first queue introduces each of its artists', () => {
  const r = run(
    [
      ev(ANA, 'Duet', 'Aurora Fields, Birch Lane', oct(MON, 9)),
      ...many(BEN, 2, { artist: 'Aurora Fields', at: (i) => oct(TUE, 9, i) }),
      ...many(BEN, 3, { artist: 'Birch Lane', track: (i) => `Birch ${i}`, at: (i) => oct(TUE, 10, i) }),
    ],
    { introducedMin: 2 }
  );
  assert.deepEqual(
    pickIntro(r.office.introductions),
    [
      { artist: 'Birch Lane', firstBy: ANA, othersQueues: 3 },
      { artist: 'Aurora Fields', firstBy: ANA, othersQueues: 2 },
    ],
    'Expected both duet artists introduced by Ana, Birch Lane (3) before Aurora Fields (2)'
  );
});

/**
 * Ana first queues six artists NAMES[0..5] (one queue each, one minute apart) and Ben then queues artist i (i+1)
 * times, so othersQueues is 1..6 and the order by othersQueues is the reverse of alphabetical.
 */
function sixIntroductions(): WrappedEvent[] {
  const events: WrappedEvent[] = NAMES.slice(0, 6).map((a, i) => ev(ANA, `Intro ${a}`, a, oct(MON, 9, i)));
  NAMES.slice(0, 6).forEach((a, i) => {
    for (let k = 0; k <= i; k++) events.push(ev(BEN, `Ben ${a} ${k}`, a, oct(TUE, 9) + events.length * MINUTE));
  });
  return events;
}

// REQ-8 "office list top 5 by othersQueues". Given six introduced artists with 1..6 queues by others, the office
// list has the five with most queues by others, highest first.
// Code path: computeWrapped(...).office.introductions.
test('REQ-8: the office introductions list is the top 5 by othersQueues', () => {
  const r = run(sixIntroductions(), { introducedMin: 1 });
  assert.deepEqual(
    r.office.introductions.map((x) => [x.artist, x.othersQueues]),
    [
      [NAMES[5], 6],
      [NAMES[4], 5],
      [NAMES[3], 4],
      [NAMES[2], 3],
      [NAMES[1], 2],
    ],
    'Expected the five artists with most queues by others, highest first'
  );
});

// REQ-8 "ties by name ascending". Given three artists with 2 queues by others each, introduced in the order Dune
// Harbour, Birch Lane, Copper Owls, the list is in name order.
// Code path: computeWrapped(...).office.introductions.
test('REQ-8: introductions with equal othersQueues are ordered by artist name ascending', () => {
  const order = [NAMES[3], NAMES[1], NAMES[2]];
  const events = order.map((a, i) => ev(ANA, `Intro ${a}`, a, oct(MON, 9, i)));
  order.forEach((a) =>
    events.push(...many(BEN, 2, { artist: a, track: (i) => `Ben ${a} ${i}`, at: (i) => oct(TUE, 9, i) }))
  );
  const r = run(events, { introducedMin: 2 });
  assert.deepEqual(
    r.office.introductions.map((x) => x.artist),
    ['Birch Lane', 'Copper Owls', 'Dune Harbour'],
    'Expected the 2-2-2 tie in artist-name order'
  );
});

// REQ-16 "person list = their own introductions". Given Ana introducing Aurora Fields (3 queues by Ben) and Ben
// introducing Birch Lane (4 queues by Ana), each person's list holds only their own introduction.
// Code path: computeWrapped(opts.minQueues=1).people[].introductions.
test("REQ-16: a person's introductions are the artists they were first to queue", () => {
  const events = [
    ev(ANA, 'Ana Opener', NAMES[0], oct(MON, 9)),
    ev(BEN, 'Ben Opener', NAMES[1], oct(MON, 10)),
    ...many(BEN, 3, { artist: NAMES[0], at: (i) => oct(TUE, 9, i) }),
    ...many(ANA, 4, { artist: NAMES[1], at: (i) => oct(TUE, 10, i) }),
  ];
  const r = run(events, { introducedMin: 3, minQueues: 1 });
  assert.deepEqual(
    pickIntro(person(r, ANA).introductions),
    [{ artist: NAMES[0], firstBy: ANA, othersQueues: 3 }],
    "Expected Ana's list to hold Aurora Fields only"
  );
  assert.deepEqual(
    pickIntro(person(r, BEN).introductions),
    [{ artist: NAMES[1], firstBy: BEN, othersQueues: 4 }],
    "Expected Ben's list to hold Birch Lane only"
  );
});

// REQ-16 "artists this person introduced, top 5". Given Ana having introduced six artists (1..6 queues by others),
// her list is the top five by othersQueues.
// Code path: computeWrapped(opts.minQueues=1).people[].introductions.
test("REQ-16: a person's introductions list is capped at their top 5 by othersQueues", () => {
  const r = run(sixIntroductions(), { introducedMin: 1, minQueues: 1 });
  assert.deepEqual(
    person(r, ANA).introductions.map((x) => [x.artist, x.othersQueues]),
    [
      [NAMES[5], 6],
      [NAMES[4], 5],
      [NAMES[3], 4],
      [NAMES[2], 3],
      [NAMES[1], 2],
    ],
    "Expected Ana's five biggest introductions, highest first"
  );
});

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
// REQ-9: Office label (first match wins: friday-feeling, morning-people, afternoon-slump, creatures-of-habit,
// genre-tourists, steady-groove). Variety = distinct artists / track queues.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════

/** Twenty queues by Ana cycling through `k` artists (variety k/20), at the neutral time unless told otherwise. */
const twenty = (k: number, at?: (i: number) => number) => many(ANA, 20, { artist: (i) => NAMES[i % k], at });

// REQ-9 "friday-feeling: busiest weekday is Friday". Given twenty queues on Friday 13:00 with middling variety
// (0.3, which would otherwise be steady-groove), the label is friday-feeling.
// Code path: computeWrapped(...).office.label.
test('REQ-9: label is friday-feeling when Friday is the busiest weekday', () => {
  const r = run(twenty(6, (i) => oct(FRI, 13, i)));
  assert.equal(r.office.label, 'friday-feeling', 'Expected friday-feeling for a Friday-heavy office');
});

// REQ-9 "first match wins". Given every queue on Friday at 09:00 by one artist (so also morning-people and
// creatures-of-habit), friday-feeling still wins.
// Code path: computeWrapped(...).office.label.
test('REQ-9: friday-feeling is chosen ahead of morning-people and creatures-of-habit', () => {
  const r = run(twenty(1, (i) => oct(FRI, 9, i)));
  assert.equal(r.office.label, 'friday-feeling', 'Expected friday-feeling to beat the later rules');
});

// REQ-9 "morning-people: most queues before 12:00". Given twenty Tuesday 09:00 queues with variety 0.3, the label is
// morning-people.
// Code path: computeWrapped(...).office.label.
test('REQ-9: label is morning-people when most queues are before 12:00', () => {
  const r = run(twenty(6, (i) => oct(TUE, 9, i)));
  assert.equal(r.office.label, 'morning-people', 'Expected morning-people for a morning-heavy office');
});

// REQ-9 "first match wins". Given Tuesday 09:00 queues all by one artist (also creatures-of-habit), morning-people
// wins.
// Code path: computeWrapped(...).office.label.
test('REQ-9: morning-people is chosen ahead of creatures-of-habit', () => {
  const r = run(twenty(1, (i) => oct(TUE, 9, i)));
  assert.equal(r.office.label, 'morning-people', 'Expected morning-people to beat creatures-of-habit');
});

// REQ-9 "afternoon-slump: most queues 14:00-17:00". Given twenty Wednesday 15:00 queues with variety 0.3, the label
// is afternoon-slump.
// Code path: computeWrapped(...).office.label.
test('REQ-9: label is afternoon-slump when most queues are between 14:00 and 17:00', () => {
  const r = run(twenty(6, (i) => oct(WED, 15, i)));
  assert.equal(r.office.label, 'afternoon-slump', 'Expected afternoon-slump for an afternoon-heavy office');
});

// REQ-9 "first match wins". Given Wednesday 15:00 queues of twelve different artists (variety 1, also
// genre-tourists), afternoon-slump wins.
// Code path: computeWrapped(...).office.label.
test('REQ-9: afternoon-slump is chosen ahead of genre-tourists', () => {
  const r = run(many(ANA, 12, { artist: (i) => NAMES[i], at: (i) => oct(WED, 15, i) }));
  assert.equal(r.office.label, 'afternoon-slump', 'Expected afternoon-slump to beat genre-tourists');
});

// REQ-9 "creatures-of-habit: office variety < 0.25". Given 20 queues across 4 artists (0.2) at a neutral time, the
// label is creatures-of-habit.
// Code path: computeWrapped(...).office.label.
test('REQ-9: label is creatures-of-habit when office variety is below 0.25', () => {
  assert.equal(run(twenty(4)).office.label, 'creatures-of-habit', 'Expected creatures-of-habit at variety 0.2');
});

// REQ-9 boundary "< 0.25". Given 20 queues across exactly 5 artists (0.25), creatures-of-habit does not apply, so
// the label falls through to steady-groove.
// Code path: computeWrapped(...).office.label.
test('REQ-9: a variety of exactly 0.25 is steady-groove, not creatures-of-habit', () => {
  assert.equal(run(twenty(5)).office.label, 'steady-groove', 'Expected steady-groove at variety 0.25');
});

// REQ-9 "genre-tourists: office variety >= 0.5". Given 20 queues across exactly 10 artists (0.5), the label is
// genre-tourists.
// Code path: computeWrapped(...).office.label.
test('REQ-9: label is genre-tourists when office variety is 0.5 or more', () => {
  assert.equal(run(twenty(10)).office.label, 'genre-tourists', 'Expected genre-tourists at variety 0.5');
});

// REQ-9 boundary ">= 0.5". Given 20 queues across 9 artists (0.45) at a neutral time, the label is steady-groove.
// Code path: computeWrapped(...).office.label.
test('REQ-9: a variety of 0.45 is steady-groove, not genre-tourists', () => {
  assert.equal(run(twenty(9)).office.label, 'steady-groove', 'Expected steady-groove at variety 0.45');
});

// REQ-9 "steady-groove: none of the above". Given 20 queues across 6 artists (0.3) at a neutral time, the label is
// steady-groove.
// Code path: computeWrapped(...).office.label.
test('REQ-9: label is steady-groove when no other rule matches', () => {
  assert.equal(run(twenty(6)).office.label, 'steady-groove', 'Expected steady-groove when nothing else matches');
});

// REQ-9 "variety = distinct artists / track queues": albums do not dilute it. Given 20 track queues across 5 artists
// (0.25) plus 40 album queues, the variety is still 0.25 (steady-groove); if albums counted as track queues it would
// be below 0.25 and read creatures-of-habit.
// Code path: computeWrapped(...).office.label.
test('REQ-9: office variety divides distinct artists by track queues only', () => {
  const albums = Array.from({ length: 40 }, (_, i) => albumEv(BEN, `Album ${i}`, NAMES[0], NEUTRAL + (30 + i) * 1000));
  assert.equal(
    run([...twenty(5), ...albums]).office.label,
    'steady-groove',
    'Expected variety 5/20 = 0.25 -> steady-groove'
  );
});

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
// REQ-10: Awards
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════

/** Queues at an exact London hour on rotating October days, so the hour is unambiguous. */
const atHour = (hour: number) => (i: number) => oct(MON + (i % 7), hour, 0);

// -- earworm --

// REQ-10 "earworm (most-queued track, count>=2 ...)". Given 'Loop Song' queued four times by Ana alone and other
// tracks once, the earworm is Ana's 'Loop Song' with value 4.
// Code path: computeWrapped(...).office.awards.earworm.
test('REQ-10: earworm is the most re-queued track, with its queue count', () => {
  const r = run([
    ...plays(ANA, [['Loop Song', NAMES[0], 4]]),
    ev(BEN, 'Once A', NAMES[1], NEUTRAL + 10 * MINUTE),
    ev(CARA, 'Once B', NAMES[2], NEUTRAL + 11 * MINUTE),
  ]);
  assert.equal(r.office.awards.earworm?.track?.trackName, 'Loop Song', 'Expected the earworm track to be Loop Song');
  assert.equal(r.office.awards.earworm?.value, 4, 'Expected value to be the 4 queues of Loop Song');
  assert.equal(r.office.awards.earworm?.userId, ANA, 'Expected Ana (its only queuer) as the earworm owner');
});

// REQ-10 "userId = who queued it most". Given Loop Song queued 3 times by Ana and once by Ben, userId is Ana.
// Code path: computeWrapped(...).office.awards.earworm.userId.
test('REQ-10: earworm userId is whoever queued the track most', () => {
  const r = run(queuedBy('Loop Song', NAMES[0], { [BEN]: 1, [ANA]: 3 }));
  assert.equal(r.office.awards.earworm?.userId, ANA, 'Expected Ana (3 of 4 queues) rather than Ben');
});

// REQ-10 "userId = who queued it most", tie rule "name ascending". Given Ben and Ana each queuing Loop Song twice,
// Ana is named.
// Code path: computeWrapped(...).office.awards.earworm.userId.
test('REQ-10: earworm userId breaks a tie between top queuers by name ascending', () => {
  const r = run(queuedBy('Loop Song', NAMES[0], { [BEN]: 2, [ANA]: 2 }));
  assert.equal(r.office.awards.earworm?.userId, ANA, 'Expected Ana ahead of Ben on a 2-2 tie');
});

// REQ-10 "earworm ... count>=2". Given every track queued once, there is no earworm.
// Code path: computeWrapped(...).office.awards.earworm.
test('REQ-10: earworm is null when no track was queued twice', () => {
  const r = run([...many(ANA, 5), ...many(BEN, 5)]);
  assert.equal(r.office.awards.earworm, null, 'Expected null earworm when nothing was re-queued');
});

// REQ-10 earworm "most-queued track", global tie rule. Given Zulu Song and Alpha Song each queued twice, the earworm
// is Alpha Song.
// Code path: computeWrapped(...).office.awards.earworm.track.
test('REQ-10: earworm breaks a tie between tracks by track name ascending', () => {
  const r = run(
    plays(ANA, [
      ['Zulu Song', NAMES[0], 2],
      ['Alpha Song', NAMES[1], 2],
    ])
  );
  assert.equal(r.office.awards.earworm?.track?.trackName, 'Alpha Song', 'Expected Alpha Song on a 2-2 tie');
});

// -- earlyBird / nightOwl --

// REQ-10 "earlyBird (median London hour, people with >=10 in-year queues)". Given Ana's ten queues at 08:00 London
// (07:00 UTC in BST), Ben's at 15:00 and Cara's at 23:00, the early bird is Ana with value 8.
// Code path: computeWrapped(...).office.awards.earlyBird.
test('REQ-10: earlyBird is the person with the lowest median London hour', () => {
  const r = run([
    ...many(ANA, 10, { at: atHour(8) }),
    ...many(BEN, 10, { at: atHour(15) }),
    ...many(CARA, 10, { at: atHour(23) }),
  ]);
  assert.deepEqual(
    [r.office.awards.earlyBird?.userId, r.office.awards.earlyBird?.value],
    [ANA, 8],
    'Expected Ana with a median hour of 8 (London time)'
  );
});

// REQ-10 "nightOwl (median London hour ...)". Same fixture: the night owl is Cara with value 23.
// Code path: computeWrapped(...).office.awards.nightOwl.
test('REQ-10: nightOwl is the person with the highest median London hour', () => {
  const r = run([
    ...many(ANA, 10, { at: atHour(8) }),
    ...many(BEN, 10, { at: atHour(15) }),
    ...many(CARA, 10, { at: atHour(23) }),
  ]);
  assert.deepEqual(
    [r.office.awards.nightOwl?.userId, r.office.awards.nightOwl?.value],
    [CARA, 23],
    'Expected Cara with a median hour of 23 (London time)'
  );
});

// REQ-10 "median". Given Dev's 11 queues at 06:00 x5, 09:00 x1 and 22:00 x5 (median 9, mean 13.5), Ben's ten at
// 12:00 and Cara's ten at 20:00, the early bird is Dev (median 9); by mean Ben (12) would win.
// Code path: computeWrapped(...).office.awards.earlyBird.
test('REQ-10: earlyBird uses the median hour, not the mean', () => {
  const dev = many(DEV, 11, { at: (i) => oct(MON + (i % 7), i < 5 ? 6 : i === 5 ? 9 : 22, 0) });
  const r = run([...dev, ...many(BEN, 10, { at: atHour(12) }), ...many(CARA, 10, { at: atHour(20) })]);
  assert.deepEqual(
    [r.office.awards.earlyBird?.userId, r.office.awards.earlyBird?.value],
    [DEV, 9],
    "Expected Dev with median 9 (their mean is 13.5, which would lose to Ben's 12)"
  );
});

// REQ-10 "people with >=10 in-year queues". Given Ana with only nine queues at 05:00, Ben with ten at 10:00 and Cara
// with ten at 20:00, Ana is not eligible and the early bird is Ben.
// Code path: computeWrapped(...).office.awards.earlyBird.
test('REQ-10: earlyBird considers only people with at least 10 queues', () => {
  const r = run([
    ...many(ANA, 9, { at: atHour(5) }),
    ...many(BEN, 10, { at: atHour(10) }),
    ...many(CARA, 10, { at: atHour(20) }),
  ]);
  assert.deepEqual(
    [r.office.awards.earlyBird?.userId, r.office.awards.earlyBird?.value],
    [BEN, 10],
    'Expected Ben (10 queues, median 10); Ana has only 9 queues'
  );
});

// REQ-10 "earlyBird/nightOwl ... null if fewer than 2 such people". Given only Ana with 10+ queues (Ben has 9),
// both awards are null.
// Code path: computeWrapped(...).office.awards.earlyBird / nightOwl.
test('REQ-10: earlyBird and nightOwl are null with fewer than two eligible people', () => {
  const r = run([...many(ANA, 10, { at: atHour(8) }), ...many(BEN, 9, { at: atHour(22) })]);
  assert.deepEqual(
    [r.office.awards.earlyBird, r.office.awards.nightOwl],
    [null, null],
    'Expected both time-of-day awards to be null when only one person has 10+ queues'
  );
});

// REQ-10 earlyBird, global tie rule "name ascending". Given Ana and Ben both with median hour 8, and Cara at 20,
// the early bird is Ana.
// Code path: computeWrapped(...).office.awards.earlyBird.
test('REQ-10: earlyBird breaks a tie on median hour by name ascending', () => {
  const r = run([
    ...many(BEN, 10, { at: atHour(8) }),
    ...many(ANA, 10, { at: atHour(8) }),
    ...many(CARA, 10, { at: atHour(20) }),
  ]);
  assert.equal(r.office.awards.earlyBird?.userId, ANA, 'Expected Ana ahead of Ben on equal median hours');
});

// -- longestTrack / shortestTrack --

/**
 * Long One (600000 ms): Cara queued it in 2025; in 2026 Ben first, then Ana three times. Huge Epic (700000 ms) was
 * queued in 2025 only. Mid Song 300000 ms. Short One 90000 ms by Cara. Mystery has no known length.
 */
function lengthFixture() {
  const events = [
    ev(CARA, 'Long One', NAMES[0], gmt(2025, 6, 1, 12)),
    ev(DEV, 'Huge Epic', NAMES[1], gmt(2025, 6, 2, 12)),
    ev(BEN, 'Long One', NAMES[0], oct(MON, 10)),
    ...[0, 1, 2].map((i) => ev(ANA, 'Long One', NAMES[0], oct(TUE, 10, i))),
    ev(ANA, 'Mid Song', NAMES[2], oct(TUE, 11)),
    ev(CARA, 'Short One', NAMES[3], oct(TUE, 12)),
    ev(DEV, 'Mystery', NAMES[4], oct(TUE, 13)),
  ];
  const meta = metaByName({
    'Long One': { durationMs: 600_000 },
    'Huge Epic': { durationMs: 700_000 },
    'Mid Song': { durationMs: 300_000 },
    'Short One': { durationMs: 90_000 },
  });
  return { events, meta };
}

// REQ-10 "longestTrack (by known durationMs, userId = first queuer)". Given the fixture above, the longest 2026
// track is Long One (600000 ms), credited to Ben who queued it first in 2026 even though Ana queued it more; the
// 700000 ms track only queued in 2025 does not count.
// Code path: computeWrapped(meta).office.awards.longestTrack.
test('REQ-10: longestTrack is the longest in-year track, credited to its first queuer', () => {
  const { events, meta } = lengthFixture();
  const a = run(events, {}, meta).office.awards.longestTrack;
  assert.deepEqual(
    [a?.track?.trackName, a?.value, a?.userId],
    ['Long One', 600_000, BEN],
    'Expected Long One (600000 ms) first queued in 2026 by Ben'
  );
});

// REQ-10 "shortestTrack (by known durationMs, userId = first queuer)". Given the fixture above, the shortest track
// is Short One (90000 ms) by Cara; the track with no known length is ignored.
// Code path: computeWrapped(meta).office.awards.shortestTrack.
test('REQ-10: shortestTrack is the shortest in-year track of known length, credited to its first queuer', () => {
  const { events, meta } = lengthFixture();
  const a = run(events, {}, meta).office.awards.shortestTrack;
  assert.deepEqual(
    [a?.track?.trackName, a?.value, a?.userId],
    ['Short One', 90_000, CARA],
    'Expected Short One (90000 ms) queued by Cara'
  );
});

// REQ-10 longest/shortest "known durationMs". Given track queues with no known lengths, both awards are null.
// Code path: computeWrapped(meta).office.awards.longestTrack / shortestTrack.
test('REQ-10: longestTrack and shortestTrack are null when no length is known', () => {
  const r = run(many(ANA, 3));
  assert.deepEqual(
    [r.office.awards.longestTrack, r.office.awards.shortestTrack],
    [null, null],
    'Expected null awards without track lengths'
  );
});

// -- mostExplicit --

const explicitMeta = (events: WrappedEvent[], explicitCount: number) =>
  metaOf(events, (_, i) => ({ durationMs: 1000, explicit: i < explicitCount }));

// REQ-10 "mostExplicit (highest % explicit among people with >=10 track queues that have a known explicit flag)".
// Given Ana 5 of 10 explicit, Ben 8 of 10 and Cara 9 of 9 (too few queues), Ben wins with 80.
// Code path: computeWrapped(meta).office.awards.mostExplicit.
test('REQ-10: mostExplicit is the person with the highest explicit percentage among those with 10+ flagged queues', () => {
  const ana = many(ANA, 10);
  const ben = many(BEN, 10);
  const cara = many(CARA, 9);
  const meta = new Map([...explicitMeta(ana, 5), ...explicitMeta(ben, 8), ...explicitMeta(cara, 9)]);
  const a = run([...ana, ...ben, ...cara], {}, meta).office.awards.mostExplicit;
  assert.deepEqual(
    [a?.userId, a?.value],
    [BEN, 80],
    'Expected Ben at 80%; Cara has only 9 flagged queues so is not eligible'
  );
});

// REQ-10 "that have a known explicit flag". Given Dev with 10 flagged queues (4 explicit) plus 5 queues whose
// explicit flag is null or missing, the percentage is 4/10 = 40, not 4/15.
// Code path: computeWrapped(meta).office.awards.mostExplicit.
test('REQ-10: mostExplicit percentage is measured over queues with a known explicit flag only', () => {
  const flagged = many(DEV, 10);
  const unknownNull = many(DEV, 3, { track: (i) => `null flag ${i}` });
  const unknownMissing = many(DEV, 2, { track: (i) => `no meta ${i}` });
  const meta = new Map([
    ...explicitMeta(flagged, 4),
    ...metaOf(unknownNull, () => ({ durationMs: 1000, explicit: null })),
  ]);
  const a = run([...flagged, ...unknownNull, ...unknownMissing], {}, meta).office.awards.mostExplicit;
  assert.deepEqual([a?.userId, a?.value], [DEV, 40], 'Expected 40%: only the ten flagged queues form the denominator');
});

// REQ-10 "among people with >=10 track queues ...". Given the only person having 9 flagged queues, there is no
// winner.
// Code path: computeWrapped(meta).office.awards.mostExplicit.
test('REQ-10: mostExplicit is null when nobody has 10 flagged track queues', () => {
  const cara = many(CARA, 9);
  assert.equal(
    run(cara, {}, explicitMeta(cara, 9)).office.awards.mostExplicit,
    null,
    'Expected null with only 9 flagged queues'
  );
});

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
// REQ-11: Quiz
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════

/** Four tracks, each queued by 3+ people, most-queued first: One (12), Two (9), Three (6), Four (3). */
function quizFixture(): WrappedEvent[] {
  return [
    ...queuedBy('Quiz One', NAMES[0], { [ANA]: 5, [BEN]: 4, [CARA]: 3 }),
    ...queuedBy('Quiz Two', NAMES[1], { [BEN]: 4, [CARA]: 3, [DEV]: 2 }, NEUTRAL + 20 * MINUTE),
    ...queuedBy('Quiz Three', NAMES[2], { [CARA]: 3, [DEV]: 2, [ANA]: 1 }, NEUTRAL + 40 * MINUTE),
    ...queuedBy('Quiz Four', NAMES[3], { [DEV]: 1, [ANA]: 1, [BEN]: 1 }, NEUTRAL + 60 * MINUTE),
  ];
}

// REQ-11 "up to 3 questions". Given four tracks each queued by at least three people, the quiz has three questions,
// for the three most-queued tracks in rank order.
// Code path: computeWrapped(...).office.quiz.
test('REQ-11: the quiz has at most 3 questions, from the top tracks in rank order', () => {
  const r = run(quizFixture());
  assert.deepEqual(
    trackNames(r.office.quiz.map((q) => q.track)),
    ['Quiz One', 'Quiz Two', 'Quiz Three'],
    'Expected the top three tracks, in order'
  );
});

// REQ-11 "answer = who queued that track most". Given the fixture above, the answers are Ana, Ben and Cara.
// Code path: computeWrapped(...).office.quiz[].answer.
test('REQ-11: each answer is the person who queued that track most', () => {
  const r = run(quizFixture());
  assert.deepEqual(
    r.office.quiz.map((q) => q.answer),
    [ANA, BEN, CARA],
    'Expected answers Ana (5), Ben (4), Cara (3)'
  );
});

// REQ-11 "choices = answer + the two other people who queued it most, sorted alphabetically". Given the fixture
// above, each question offers exactly those three names in alphabetical order.
// Code path: computeWrapped(...).office.quiz[].choices.
test('REQ-11: choices are the answer plus the two next-biggest queuers, sorted alphabetically', () => {
  const r = run(quizFixture());
  assert.deepEqual(
    r.office.quiz.map((q) => q.choices),
    [
      [ANA, BEN, CARA],
      [BEN, CARA, DEV],
      [ANA, CARA, DEV],
    ],
    'Expected three alphabetical names per question: One (Ana, Ben, Cara), Two (Ben, Cara, Dev), Three (Ana, Cara, Dev)'
  );
});

// REQ-11 "Exactly 3 distinct names". Given the fixture above, every question has three distinct choices including
// its answer.
// Code path: computeWrapped(...).office.quiz[].choices.
test('REQ-11: every question has exactly three distinct choices including the answer', () => {
  const r = run(quizFixture());
  assert.equal(r.office.quiz.length, 3, 'Expected three questions to check');
  for (const q of r.office.quiz) {
    assert.equal(
      new Set(q.choices).size,
      3,
      `Expected 3 distinct choices for ${q.track.trackName}, got ${q.choices.join(', ')}`
    );
    assert.ok(
      q.choices.includes(q.answer),
      `Expected the answer ${q.answer} among the choices for ${q.track.trackName}`
    );
  }
});

// REQ-11 "choices ... sorted alphabetically" (not answer-first). Given Zed queuing a track 5 times, Ben 3 and Cara 2,
// the choices are Ben, Cara, Zed.
// Code path: computeWrapped(...).office.quiz[0].
test('REQ-11: choices are in alphabetical order even when the answer sorts last', () => {
  const r = run(queuedBy('Quiz One', NAMES[0], { [ZED]: 5, [BEN]: 3, [CARA]: 2 }));
  assert.deepEqual(
    [r.office.quiz[0]?.answer, r.office.quiz[0]?.choices],
    [ZED, [BEN, CARA, ZED]],
    'Expected answer Zed with choices Ben, Cara, Zed'
  );
});

// REQ-11 "two other people who queued it most". Given Ana 5, Ben 3, Cara 2, Dev 2 on one track, the third choice is
// Cara over Dev (a tie on 2 broken by name ascending), and Dev is left out.
// Code path: computeWrapped(...).office.quiz[0].choices.
test('REQ-11: the choices exclude the lesser queuers and break ties by name ascending', () => {
  const r = run(queuedBy('Quiz One', NAMES[0], { [ANA]: 5, [BEN]: 3, [DEV]: 2, [CARA]: 2 }));
  assert.deepEqual(
    r.office.quiz[0]?.choices,
    [ANA, BEN, CARA],
    'Expected Ana, Ben and Cara; Dev ties with Cara but sorts later'
  );
});

// REQ-11 "answer ... (tie: name asc)". Given Ben and Ana each queuing a track twice and Cara once, the answer is Ana.
// Code path: computeWrapped(...).office.quiz[0].answer.
test('REQ-11: a tie for the most queues is answered by name ascending', () => {
  const r = run(queuedBy('Quiz One', NAMES[0], { [BEN]: 2, [ANA]: 2, [CARA]: 1 }));
  assert.equal(r.office.quiz[0]?.answer, ANA, 'Expected Ana ahead of Ben on a 2-2 tie');
});

// REQ-11 "queued by at least 3 distinct people". Given the office's most-queued track queued by only two people
// (11 queues) and another track by three people, the quiz has one question, for the three-person track.
// Code path: computeWrapped(...).office.quiz.
test('REQ-11: only tracks queued by at least three distinct people become questions', () => {
  const r = run([
    ...queuedBy('Hit Duo', NAMES[0], { [ANA]: 6, [BEN]: 5 }),
    ...queuedBy('Trio Track', NAMES[1], { [ANA]: 3, [BEN]: 2, [CARA]: 1 }, NEUTRAL + 20 * MINUTE),
  ]);
  assert.deepEqual(
    trackNames(r.office.quiz.map((q) => q.track)),
    ['Trio Track'],
    'Expected a single question, for the track queued by three people'
  );
});

// REQ-11 "if fewer qualify, fewer questions". Given no track queued by three people, the quiz is empty.
// Code path: computeWrapped(...).office.quiz.
test('REQ-11: the quiz is empty when no track was queued by three people', () => {
  const r = run([...queuedBy('Hit Duo', NAMES[0], { [ANA]: 6, [BEN]: 5 })]);
  assert.deepEqual(r.office.quiz, [], 'Expected no questions');
});

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
// REQ-12: Office Queuedle
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════

// REQ-12 "null when no scores". Given no scores at all, office queuedle is null.
// Code path: computeWrapped(scores).office.queuedle.
test('REQ-12: queuedle is null when there are no scores', () => {
  assert.equal(run(many(ANA, 3), {}, new Map(), []).office.queuedle, null, 'Expected null queuedle without scores');
});

// REQ-12 "in-year scores only ... completedAt may be ISO string or ms". Given scores completed at 2025-12-31T23:30Z
// (ISO), 2027-01-01T00:00Z (ms) and 2026-01-01T00:00Z (ISO), only the last is in 2026 London time.
// Code path: computeWrapped(scores).office.queuedle.games.
test('REQ-12: only scores completed within the year count, whether the date is ISO text or milliseconds', () => {
  const r = run([], {}, new Map(), [
    score(ANA, 50, '2025-12-31T23:30:00Z'),
    score(ANA, 60, gmt(2027, 1, 1, 0, 0)),
    score(BEN, 70, '2026-01-01T00:00:00Z'),
  ]);
  assert.equal(r.office.queuedle?.games, 1, 'Expected one in-year game');
  assert.equal(r.office.queuedle?.players, 1, 'Expected one player with an in-year game');
});

// REQ-12 "null when no scores" (in-year). Given only scores from other years, queuedle is null.
// Code path: computeWrapped(scores).office.queuedle.
test('REQ-12: queuedle is null when every score is from another year', () => {
  const r = run([], {}, new Map(), [score(ANA, 50, '2025-12-31T23:59:00Z'), score(BEN, 60, gmt(2027, 1, 1, 0, 0))]);
  assert.equal(r.office.queuedle, null, 'Expected null queuedle when no score falls in 2026');
});

// REQ-12 "games, players". Given three games by Ana (one with an ISO date, one in ms) and two by Ben, queuedle
// reports five games and two players.
// Code path: computeWrapped(scores).office.queuedle.
test('REQ-12: queuedle counts in-year games and distinct players', () => {
  const r = run([], {}, new Map(), [
    score(ANA, 50, '2026-02-01T12:00:00Z'),
    score(ANA, 60, gmt(2026, 3, 1, 12)),
    score(ANA, 70, '2026-04-01T12:00:00Z'),
    score(BEN, 80),
    score(BEN, 90),
  ]);
  assert.equal(r.office.queuedle?.games, 5, 'Expected 5 games');
  assert.equal(r.office.queuedle?.players, 2, 'Expected 2 players (Ana and Ben)');
});

// REQ-12 "champion = best average total among players with >=5 games". Given Ana averaging 80 over 5 games, Ben
// averaging 90 over only 4 and Cara averaging 70 over 5, the champion is Ana.
// Code path: computeWrapped(scores).office.queuedle.champion.
test('REQ-12: the champion has the best average among players with at least 5 games', () => {
  const scores = [
    ...[70, 80, 90, 60, 100].map((t) => score(ANA, t)),
    ...[90, 90, 90, 90].map((t) => score(BEN, t)),
    ...[70, 70, 70, 70, 70].map((t) => score(CARA, t)),
  ];
  const c = run([], {}, new Map(), scores).office.queuedle?.champion;
  assert.deepEqual(
    c && { userName: c.userName, avg: c.avg, games: c.games },
    { userName: ANA, avg: 80, games: 5 },
    'Expected Ana (average 80, 5 games); Ben has only 4 games'
  );
});

// REQ-12 "champion ... null" when nobody qualifies. Given each player with fewer than 5 games, queuedle still
// reports games and players but the champion is null.
// Code path: computeWrapped(scores).office.queuedle.
test('REQ-12: the champion is null when nobody has played 5 games', () => {
  const r = run([], {}, new Map(), [score(ANA, 90), score(ANA, 80), score(BEN, 70)]);
  assert.equal(r.office.queuedle?.champion, null, 'Expected no champion with fewer than 5 games each');
  assert.equal(r.office.queuedle?.games, 3, 'Expected the summary to exist with 3 games');
});

// REQ-12 champion, global tie rule "name ascending". Given Ben and Ana both averaging 80 over 5 games, Ana is champion.
// Code path: computeWrapped(scores).office.queuedle.champion.
test('REQ-12: champions with equal averages are ordered by name ascending', () => {
  const scores = [...[80, 80, 80, 80, 80].map((t) => score(BEN, t)), ...[80, 80, 80, 80, 80].map((t) => score(ANA, t))];
  assert.equal(
    run([], {}, new Map(), scores).office.queuedle?.champion?.userName,
    ANA,
    'Expected Ana ahead of Ben on equal averages'
  );
});

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
// REQ-13 / REQ-21: Who gets a personal section
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════

// REQ-13 "only those with >= minQueues (default 10) in-year queues appear". Given Ana with exactly 10, she appears.
// Code path: computeWrapped(...).people.
test('REQ-13: a person with exactly 10 in-year queues has a personal section', () => {
  const r = run(many(ANA, 10));
  assert.deepEqual(
    r.people.map((p) => p.userId),
    [ANA],
    'Expected Ana (10 queues) in people'
  );
});

// REQ-13 "a person with 9 does not". Given Ana with 10 and Ben with 9, only Ana appears.
// Code path: computeWrapped(...).people.
test('REQ-13: a person with 9 in-year queues has no personal section', () => {
  const r = run([...many(ANA, 10), ...many(BEN, 9)]);
  assert.deepEqual(
    r.people.map((p) => p.userId),
    [ANA],
    'Expected only Ana; Ben has 9 queues'
  );
});

// REQ-13 "in-year queues". Given Ben with six queues in 2026 and six in 2025, he has only six in-year queues.
// Code path: computeWrapped(...).people.
test('REQ-13: only in-year queues count towards the minimum', () => {
  const r = run([
    ...many(ANA, 10),
    ...many(BEN, 6),
    ...many(BEN, 6, { track: (i) => `Old ${i}`, at: (i) => gmt(2025, 5, 1, 12, i) }),
  ]);
  assert.deepEqual(
    r.people.map((p) => p.userId),
    [ANA],
    'Expected Ben excluded: 6 queues in 2026'
  );
});

// REQ-13 / REQ-14 "queues" vs "trackQueues". Given Ana with eight track queues and two album queues, she qualifies
// with 10 queues of which 8 are track queues.
// Code path: computeWrapped(...).people[].queues / trackQueues.
test("REQ-13: a person's queues include album queues and trackQueues does not", () => {
  const albums = [0, 1].map((i) => albumEv(ANA, `Album ${i}`, NAMES[1], NEUTRAL + (30 + i) * MINUTE));
  const p = person(run([...many(ANA, 8), ...albums]), ANA);
  assert.deepEqual([p.queues, p.trackQueues], [10, 8], 'Expected queues 10 (albums included) and trackQueues 8');
});

// REQ-21 "minQueues ... echoed in the result". Given minQueues 3, Ana (3 queues) appears, Ben (2) does not, and the
// result reports minQueues 3.
// Code path: computeWrapped(opts.minQueues).people / .minQueues.
test('REQ-21: minQueues sets the threshold for personal sections', () => {
  const r = run([...many(ANA, 3), ...many(BEN, 2)], { minQueues: 3 });
  assert.deepEqual(
    r.people.map((p) => p.userId),
    [ANA],
    'Expected only Ana (3 queues) with minQueues 3'
  );
  assert.equal(r.minQueues, 3, 'Expected the result to echo minQueues 3');
});

// REQ-21 "minQueues (default 10)". Given no minQueues option, the result reports 10.
// Code path: computeWrapped(...).minQueues.
test('REQ-21: minQueues defaults to 10 in the result', () => {
  assert.equal(run(many(ANA, 10)).minQueues, 10, 'Expected the default minQueues of 10 to be echoed');
});

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
// REQ-14: Share and rank
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════

/** Dev 15 queues, Ana 12, Ben 12, Zed 3 (below the minimum): 42 queues, four queuers. */
const rankFixture = () => [...many(DEV, 15), ...many(ANA, 12), ...many(BEN, 12), ...many(ZED, 3)];

// REQ-14 "share = queues / office totalQueues". Given the fixture (42 queues in all, including Zed's three), Ana's
// share is 12/42.
// Code path: computeWrapped(...).people[].share.
test("REQ-14: share is the person's queues divided by all of the office's queues", () => {
  const p = person(run(rankFixture()), ANA);
  assert.ok(Math.abs(p.share - 12 / 42) < 1e-9, `Expected share 12/42 (0.2857), got ${p.share}`);
});

// REQ-14 "rank 1-based by queues (ties by name asc)". Given Dev 15, Ana 12, Ben 12, the ranks are Dev 1, Ana 2,
// Ben 3.
// Code path: computeWrapped(...).people[].rank.
test('REQ-14: rank is 1-based by queues, ties broken by name ascending', () => {
  const r = run(rankFixture());
  assert.deepEqual(
    [DEV, ANA, BEN].map((n) => person(r, n).rank),
    [1, 2, 3],
    'Expected Dev 1st (15), Ana 2nd and Ben 3rd (12 each, Ana first by name)'
  );
});

// REQ-14 "`of` = number of in-year queuers", counting people below the minimum. Given four queuers including Zed
// with 3 queues, `of` is 4.
// Code path: computeWrapped(...).people[].of.
test('REQ-14: of is the number of everyone who queued in the year, qualifying or not', () => {
  const r = run(rankFixture());
  assert.deepEqual(
    [DEV, ANA, BEN].map((n) => person(r, n).of),
    [4, 4, 4],
    'Expected of = 4 (Dev, Ana, Ben, Zed)'
  );
});

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
// REQ-15: Person top tracks, artists and most re-queued
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════

/** Ana: six tracks queued 6,5,4,3,2,1 times (21 queues). Ben also queues Song F twice, plus 8 other tracks. */
function personFixture(): WrappedEvent[] {
  return [
    ...plays(ANA, [
      ['Song F', NAMES[5], 6],
      ['Song E', NAMES[4], 5],
      ['Song D', NAMES[3], 4],
      ['Song C', NAMES[2], 3],
      ['Song B', NAMES[1], 2],
      ['Song A', NAMES[0], 1],
    ]),
    ...plays(BEN, [
      ['Song F', NAMES[5], 2],
      ['Ben Filler', NAMES[7], 8],
    ]),
  ];
}

// REQ-15 "person topTracks top 5". Given the fixture, Ana's top tracks are F, E, D, C, B with her own counts (6..2),
// not the office total.
// Code path: computeWrapped(...).people[].topTracks.
test("REQ-15: a person's topTracks are their own five most-queued tracks", () => {
  const p = person(run(personFixture()), ANA);
  assert.deepEqual(
    p.topTracks.map((t) => [t.trackName, t.count]),
    [
      ['Song F', 6],
      ['Song E', 5],
      ['Song D', 4],
      ['Song C', 3],
      ['Song B', 2],
    ],
    "Expected Ana's own top five with her own counts (Ben's queues of Song F excluded)"
  );
});

// REQ-15 "person ... topArtists top 6". Given the fixture plus one queue of a seventh artist, Ana's top artists are
// the six most queued by her.
// Code path: computeWrapped(...).people[].topArtists.
test("REQ-15: a person's topArtists are their own six most-queued artists", () => {
  const p = person(run([...personFixture(), ev(ANA, 'Song G', NAMES[8], NEUTRAL + 500 * MINUTE)]), ANA);
  assert.deepEqual(
    p.topArtists.map((a) => [a.artist, a.count]),
    [
      [NAMES[5], 6],
      [NAMES[4], 5],
      [NAMES[3], 4],
      [NAMES[2], 3],
      [NAMES[1], 2],
      [NAMES[0], 1],
    ],
    "Expected Ana's own top six artists with her own counts"
  );
});

// REQ-15 artists split as elsewhere. Given Ana queuing a duet "Aurora Fields, Birch Lane" ten times, both artists
// have 10.
// Code path: computeWrapped(...).people[].topArtists.
test("REQ-15: a person's topArtists credit every artist of a multi-artist track", () => {
  const p = person(run(plays(ANA, [['Duet', 'Aurora Fields, Birch Lane', 10]])), ANA);
  assert.deepEqual(
    p.topArtists.map((a) => [a.artist, a.count]),
    [
      ['Aurora Fields', 10],
      ['Birch Lane', 10],
    ],
    'Expected both duet artists credited, tied in name order'
  );
});

// REQ-15 "mostRequeued only when count >= 2". Given the fixture, Ana's most re-queued track is Song F (6).
// Code path: computeWrapped(...).people[].mostRequeued.
test("REQ-15: mostRequeued is the person's most-queued track when queued at least twice", () => {
  const p = person(run(personFixture()), ANA);
  assert.deepEqual([p.mostRequeued?.trackName, p.mostRequeued?.count], ['Song F', 6], 'Expected Song F with 6 queues');
});

// REQ-15 "else null". Given Ana queuing ten different tracks once each, mostRequeued is null.
// Code path: computeWrapped(...).people[].mostRequeued.
test('REQ-15: mostRequeued is null when nothing was queued twice', () => {
  assert.equal(person(run(many(ANA, 10)), ANA).mostRequeued, null, 'Expected null when every track was queued once');
});

// REQ-15 mostRequeued, global tie rule "name ascending". Given Zulu Song and Alpha Song each queued twice (Zulu
// first), Alpha Song is the most re-queued.
// Code path: computeWrapped(...).people[].mostRequeued.
test('REQ-15: mostRequeued breaks a tie by track name ascending', () => {
  const events = [
    ...plays(ANA, [
      ['Zulu Song', NAMES[0], 2],
      ['Alpha Song', NAMES[1], 2],
    ]),
    ...many(ANA, 6, { track: (i) => `Single ${i}`, at: (i) => NEUTRAL + (20 + i) * MINUTE }),
  ];
  assert.equal(person(run(events), ANA).mostRequeued?.trackName, 'Alpha Song', 'Expected Alpha Song on a 2-2 tie');
});

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
// REQ-17: Person variety and label
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════

/** Ten track queues by Ana across `k` distinct artists: variety k/10. */
const tenQueues = (k: number) => many(ANA, 10, { artist: (i) => NAMES[i % k] });

// REQ-17 "variety = distinct artists / track queues". Given ten queues across four artists, variety is 0.4.
// Code path: computeWrapped(...).people[].variety.
test('REQ-17: variety is distinct artists divided by track queues', () => {
  assert.equal(person(run(tenQueues(4)), ANA).variety, 0.4, 'Expected 4 artists / 10 queues = 0.4');
});

// REQ-17 "variety < 0.3 loyalist". Given variety 0.2, the label is loyalist.
// Code path: computeWrapped(...).people[].label.
test('REQ-17: a person with variety below 0.3 is a loyalist', () => {
  assert.equal(person(run(tenQueues(2)), ANA).label, 'loyalist', 'Expected loyalist at variety 0.2');
});

// REQ-17 boundary "< 0.3". Given variety exactly 0.3, the label is all-rounder.
// Code path: computeWrapped(...).people[].label.
test('REQ-17: a variety of exactly 0.3 is an all-rounder', () => {
  assert.equal(person(run(tenQueues(3)), ANA).label, 'all-rounder', 'Expected all-rounder at variety 0.3');
});

// REQ-17 "else all-rounder". Given variety 0.5, the label is all-rounder.
// Code path: computeWrapped(...).people[].label.
test('REQ-17: a person with variety between 0.3 and 0.6 is an all-rounder', () => {
  assert.equal(person(run(tenQueues(5)), ANA).label, 'all-rounder', 'Expected all-rounder at variety 0.5');
});

// REQ-17 boundary ">= 0.6 explorer". Given variety exactly 0.6, the label is explorer.
// Code path: computeWrapped(...).people[].label.
test('REQ-17: a person with variety of 0.6 or more is an explorer', () => {
  assert.equal(person(run(tenQueues(6)), ANA).label, 'explorer', 'Expected explorer at variety 0.6');
});

// REQ-17 label is per person. Given Ana a loyalist (one artist) and Ben an explorer (ten artists), each gets their
// own label.
// Code path: computeWrapped(...).people[].label.
test('REQ-17: each person gets their own label', () => {
  const r = run([...tenQueues(1), ...many(BEN, 10, { artist: (i) => NAMES[i] })]);
  assert.deepEqual(
    [person(r, ANA).label, person(r, BEN).label],
    ['loyalist', 'explorer'],
    'Expected Ana loyalist and Ben explorer'
  );
});

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
// REQ-18: Person months
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════

// REQ-18 "person months as office months but for them". Given Ana's 10 queues in January (3), March (1) and June
// (6) and Ben's queues in February, Ana's months cover only her own queues, ascending, each with her top artist.
// Code path: computeWrapped(...).people[].months.
test("REQ-18: a person's months list only their own track queues, with their top artist each month", () => {
  const ana = [
    ev(ANA, 'J1', NAMES[0], gmt(2026, 1, 15, 12)),
    ev(ANA, 'J2', NAMES[0], gmt(2026, 1, 16, 12)),
    ev(ANA, 'J3', NAMES[1], gmt(2026, 1, 17, 12)),
    ev(ANA, 'M1', NAMES[2], gmt(2026, 3, 10, 12)),
    ...[0, 1, 2, 3].map((i) => ev(ANA, `U${i}`, NAMES[3], bst(6, 10 + i, 12))),
    ...[4, 5].map((i) => ev(ANA, `U${i}`, NAMES[4], bst(6, 10 + i, 12))),
  ];
  const ben = many(BEN, 10, { at: (i) => gmt(2026, 2, 1 + i, 12) });
  const p = person(run([...ana, ...ben]), ANA);
  assert.deepEqual(
    p.months.map((m) => [m.month, m.queues, m.topArtist]),
    [
      ['2026-01', 3, 'Aurora Fields'],
      ['2026-03', 1, 'Copper Owls'],
      ['2026-06', 6, 'Dune Harbour'],
    ],
    "Expected Ana's January, March and June only (Ben's February queues excluded), with her top artist per month"
  );
});

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
// REQ-19: Queue twin
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════

// REQ-19 "the other qualifying person sharing the most of the person's top-10 artists ... sharedArtists sorted
// alphabetically". Ana: Dune x4, Birch x3, Copper x2, Aurora x1. Ben: Aurora x4, Copper x3, Birch x2, Dune x1 (4
// shared with Ana). Cara: Dune x4, Birch x3, Copper x3 (3 shared with Ana). Ana's twin is Ben, listed alphabetically.
// Code path: computeWrapped(...).people[].twin.
function twinFixture(): WrappedEvent[] {
  return [
    ...listen(ANA, [
      [NAMES[3], 4],
      [NAMES[1], 3],
      [NAMES[2], 2],
      [NAMES[0], 1],
    ]),
    ...listen(BEN, [
      [NAMES[0], 4],
      [NAMES[2], 3],
      [NAMES[1], 2],
      [NAMES[3], 1],
    ]),
    ...listen(CARA, [
      [NAMES[3], 4],
      [NAMES[1], 3],
      [NAMES[2], 3],
    ]),
  ];
}

test('REQ-19: twin is the person sharing the most top-10 artists, with shared artists sorted alphabetically', () => {
  const t = person(run(twinFixture()), ANA).twin;
  assert.deepEqual(
    t && { userId: t.userId, sharedArtists: t.sharedArtists },
    { userId: BEN, sharedArtists: [NAMES[0], NAMES[1], NAMES[2], NAMES[3]] },
    'Expected Ben (4 shared artists) over Cara (3), listed Aurora, Birch, Copper, Dune'
  );
});

// REQ-19 "ties by name asc". Given the fixture, Cara shares 3 artists with Ana and 3 with Ben, so Ana is her twin.
// Code path: computeWrapped(...).people[].twin.
test('REQ-19: equally good twins are chosen by name ascending', () => {
  const t = person(run(twinFixture()), CARA).twin;
  assert.deepEqual(
    t && { userId: t.userId, sharedArtists: t.sharedArtists },
    { userId: ANA, sharedArtists: [NAMES[1], NAMES[2], NAMES[3]] },
    'Expected Ana (tie on 3 shared with Ben, name ascending) with Birch, Copper, Dune'
  );
});

// REQ-19 (revised 2026-12-04: always show the closest match). With the default twinMinShared of 1, a small overlap
// still makes a twin: Ana and Ben share two artists, so Ben is Ana's twin.
// Code path: computeWrapped(...).people[].twin.
test('REQ-19: the closest match is the twin even when only 2 artists are shared', () => {
  const r = run([
    ...listen(ANA, [
      [NAMES[0], 5],
      [NAMES[1], 5],
    ]),
    ...listen(BEN, [
      [NAMES[0], 5],
      [NAMES[1], 5],
    ]),
  ]);
  assert.deepEqual(
    person(r, ANA).twin,
    { userId: BEN, sharedArtists: [NAMES[0], NAMES[1]] },
    'Expected Ben as twin: 2 artists in common is enough by default'
  );
});

// REQ-19: with no artist in common there is no twin, so the card is skipped.
test('REQ-19: twin is null when no artist is shared', () => {
  const r = run([
    ...listen(ANA, [
      [NAMES[0], 5],
      [NAMES[1], 5],
    ]),
    ...listen(BEN, [
      [NAMES[2], 5],
      [NAMES[3], 5],
    ]),
  ]);
  assert.equal(person(r, ANA).twin, null, 'Expected no twin: nothing in common');
});

// REQ-19 "twinMinShared" option. Given two artists shared and twinMinShared 3, there is no twin.
// Code path: computeWrapped(opts.twinMinShared).people[].twin.
test('REQ-19: twinMinShared raises the number of shared artists needed', () => {
  const r = run(
    [
      ...listen(ANA, [
        [NAMES[0], 5],
        [NAMES[1], 5],
      ]),
      ...listen(BEN, [
        [NAMES[0], 5],
        [NAMES[1], 5],
      ]),
    ],
    { twinMinShared: 3 }
  );
  assert.equal(person(r, ANA).twin, null, 'Expected no twin with only 2 shared when twinMinShared is 3');
});

// REQ-19 "top-10 artists". Ana's top 10 are NAMES[0..9] (2 queues each); her NAMES[10] and NAMES[11] (1 each) fall
// outside it. Ben listens to NAMES[0], NAMES[1], NAMES[10], NAMES[11] heavily, so only two of Ana's top-10 artists
// are shared: Ben is her twin with those two, not with all four that overlap overall.
// Code path: computeWrapped(...).people[].twin.
test("REQ-19: only the artists in each person's top 10 are compared", () => {
  const ana = listen(ANA, [...NAMES.slice(0, 10).map((a): [string, number] => [a, 2]), [NAMES[10], 1], [NAMES[11], 1]]);
  const ben = listen(BEN, [
    [NAMES[0], 5],
    [NAMES[1], 5],
    [NAMES[10], 3],
    [NAMES[11], 3],
  ]);
  assert.deepEqual(
    person(run([...ana, ...ben]), ANA).twin,
    { userId: BEN, sharedArtists: [NAMES[0], NAMES[1]] },
    "Expected Ben as twin sharing only the 2 artists inside Ana's top 10"
  );
});

// REQ-19 "the other qualifying person". Ana: Aurora x3, Birch x3, Copper x2, Dune x2. Ben shares three of them. Zed
// (9 queues, so no personal section) shares all four; Ben is still Ana's twin.
// Code path: computeWrapped(...).people[].twin.
test('REQ-19: twin is chosen only from people with a personal section', () => {
  const r = run([
    ...listen(ANA, [
      [NAMES[0], 3],
      [NAMES[1], 3],
      [NAMES[2], 2],
      [NAMES[3], 2],
    ]),
    ...listen(BEN, [
      [NAMES[0], 4],
      [NAMES[1], 3],
      [NAMES[2], 3],
    ]),
    ...listen(ZED, [
      [NAMES[0], 3],
      [NAMES[1], 2],
      [NAMES[2], 2],
      [NAMES[3], 2],
    ]),
  ]);
  const t = person(r, ANA).twin;
  assert.deepEqual(t && t.userId, BEN, 'Expected Ben; Zed has only 9 queues so cannot be a twin');
});

// REQ-19 "the other". Given Ana as the only person with a personal section, she has no twin.
// Code path: computeWrapped(...).people[].twin.
test('REQ-19: twin is null when nobody else has a personal section', () => {
  assert.equal(person(run(many(ANA, 10)), ANA).twin, null, 'Expected null twin for the only qualifying person');
});

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
// REQ-20: Person Queuedle
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════

/** Ana: 70, 80, 90, 60, 100 (avg 80, best 100 completed 23:30Z on 30 June = 1 July London). Ben: 90 x3, 80, 100 (avg 90). */
function queuedleScores(): WrappedScore[] {
  return [
    score(ANA, 70, '2026-02-01T12:00:00Z'),
    score(ANA, 80, gmt(2026, 3, 1, 12)),
    score(ANA, 90, '2026-04-01T12:00:00Z'),
    score(ANA, 60, gmt(2026, 5, 1, 12)),
    score(ANA, 100, gmt(2026, 6, 30, 23, 30)),
    ...[90, 90, 90, 80, 100].map((t) => score(BEN, t)),
  ];
}
const twoPeople = () => [...many(ANA, 10), ...many(BEN, 10)];

// REQ-20 "games, avg, best". Given the scores above, Ana has 5 games, average 80 and best 100.
// Code path: computeWrapped(scores).people[].queuedle.
test("REQ-20: a person's Queuedle summary gives their games, average and best total", () => {
  const q = person(run(twoPeople(), {}, new Map(), queuedleScores()), ANA).queuedle;
  assert.deepEqual(q && [q.games, q.avg, q.best], [5, 80, 100], 'Expected 5 games, average 80, best 100');
});

// REQ-20 "bestDate (YYYY-MM-DD London)". Given Ana's best game completed at 23:30 UTC on 30 June (00:30 BST on 1
// July), bestDate is 2026-07-01.
// Code path: computeWrapped(scores).people[].queuedle.bestDate.
test('REQ-20: bestDate is the London calendar date of the best game', () => {
  const q = person(run(twoPeople(), {}, new Map(), queuedleScores()), ANA).queuedle;
  assert.equal(q?.bestDate, '2026-07-01', 'Expected the London date 2026-07-01, not the UTC date 2026-06-30');
});

// REQ-20 "rank among players by avg". Given Ana averaging 80 and Ben 90 (both with 5 games), Ben is 1 and Ana 2.
// Code path: computeWrapped(scores).people[].queuedle.rank.
test('REQ-20: rank orders players with 5 or more games by average', () => {
  const r = run(twoPeople(), {}, new Map(), queuedleScores());
  assert.deepEqual(
    [person(r, BEN).queuedle?.rank, person(r, ANA).queuedle?.rank],
    [1, 2],
    'Expected Ben 1st (avg 90) and Ana 2nd (avg 80)'
  );
});

// REQ-20 "rank ... (null if under 5 games)". Given Ana with four games, her summary exists but rank is null.
// Code path: computeWrapped(scores).people[].queuedle.
test('REQ-20: rank is null for a person with fewer than 5 games', () => {
  const q = person(
    run(
      twoPeople(),
      {},
      new Map(),
      [90, 80, 70, 60].map((t) => score(ANA, t))
    ),
    ANA
  ).queuedle;
  assert.deepEqual(
    q && [q.games, q.avg, q.best, q.rank],
    [4, 75, 90, null],
    'Expected 4 games, avg 75, best 90 and a null rank'
  );
});

// REQ-20 "null if never played this year". Given Ben with no scores, his queuedle is null.
// Code path: computeWrapped(scores).people[].queuedle.
test('REQ-20: queuedle is null for a person who never played', () => {
  const r = run(twoPeople(), {}, new Map(), [score(ANA, 80)]);
  assert.equal(person(r, BEN).queuedle, null, 'Expected null queuedle for Ben, who has no scores');
});

// REQ-20 "in-year scores only". Given Ana with five 2026 games (avg 80, best 100) plus a 2025 game of 100 and a
// 2027 game of 0, her summary covers only the five.
// Code path: computeWrapped(scores).people[].queuedle.
test("REQ-20: only in-year games count in a person's Queuedle summary", () => {
  const scores = [
    ...queuedleScores().filter((s) => s.userName === ANA),
    score(ANA, 100, '2025-12-31T23:30:00Z'),
    score(ANA, 0, gmt(2027, 1, 1, 0, 0)),
  ];
  const q = person(run(twoPeople(), {}, new Map(), scores), ANA).queuedle;
  assert.deepEqual(
    q && [q.games, q.avg],
    [5, 80],
    'Expected 5 games averaging 80; the 2025 and 2027 games are out of year'
  );
});

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
// REQ-24: Empty input
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════

const empty = () => computeWrapped([], new Map(), [], { year: 2026 });

// REQ-24 "does not throw". Given no events, no metadata and no scores, computeWrapped returns normally.
// Code path: computeWrapped.
test('REQ-24: empty input does not throw', () => {
  assert.doesNotThrow(() => empty(), 'Expected computeWrapped to handle empty input');
});

// REQ-24 "zero totals". Given empty input, every office count is 0 and coverage is 0.
// Code path: computeWrapped(...).office totals.
test('REQ-24: empty input gives zero office totals', () => {
  const o = empty().office;
  assert.deepEqual(
    [o.totalQueues, o.uniqueTracks, o.uniqueArtists, o.queuers, o.airtimeCoverage],
    [0, 0, 0, 0, 0],
    'Expected totalQueues, uniqueTracks, uniqueArtists, queuers and airtimeCoverage all 0'
  );
});

// REQ-24 "null single values". Given empty input, every single value that cannot be worked out is null.
// Code path: computeWrapped(...) dataFrom, airtimeMs, firstSong, busiest, label, queuedle and awards.
test('REQ-24: empty input gives null single values', () => {
  const r = empty();
  const a = r.office.awards;
  assert.deepEqual(
    [r.dataFrom, r.office.airtimeMs, r.office.firstSong, r.office.busiest, r.office.label, r.office.queuedle],
    [null, null, null, null, null, null],
    'Expected dataFrom, airtimeMs, firstSong, busiest, label and queuedle to be null'
  );
  assert.deepEqual(
    [a.earworm, a.earlyBird, a.nightOwl, a.longestTrack, a.shortestTrack, a.mostExplicit],
    [null, null, null, null, null, null],
    'Expected every award to be null'
  );
});

// REQ-24 "empty lists ... no people". Given empty input, every list is empty, there are no people, and the year and
// minQueues are echoed.
// Code path: computeWrapped(...) office lists and people.
test('REQ-24: empty input gives empty lists and no people', () => {
  const r = empty();
  const o = r.office;
  assert.deepEqual(
    [o.topTracks, o.topArtists, o.topAlbums, o.months, o.introductions, o.quiz, r.people],
    [[], [], [], [], [], [], []],
    'Expected topTracks, topArtists, topAlbums, months, introductions, quiz and people to be empty'
  );
  assert.deepEqual([r.year, r.minQueues], [2026, 10], 'Expected the year and the default minQueues to be echoed');
});

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
// REQ-25: Cut-off (opts.cutoffMs) and dataTo
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════

/** The Wrapped 2026 cut-off: 2026-12-01T00:00 London (GMT in winter). */
const CUTOFF = gmt(2026, 12, 1, 0, 0);
const JUST_BEFORE = gmt(2026, 11, 30, 23, 59);

// REQ-25 "events with timestamp >= cutoffMs are ignored everywhere, exactly like out-of-year events". Given a queue
// at 23:59 on 30 November, one exactly at the cut-off and one a day later, only the first counts in the office totals.
// Code path: computeWrapped(opts.cutoffMs).office totals, firstSong and dataFrom.
test('REQ-25: office totals count an event just before the cut-off and ignore one at or after it', () => {
  const r = run(
    [
      ev(ANA, 'Before Cut', NAMES[0], JUST_BEFORE),
      ev(BEN, 'At Cut', NAMES[1], CUTOFF),
      ev(CARA, 'After Cut', NAMES[2], gmt(2026, 12, 2, 12)),
    ],
    { cutoffMs: CUTOFF }
  );
  assert.equal(r.office.totalQueues, 1, 'Expected only the 23:59 queue to count');
  assert.equal(r.office.uniqueTracks, 1, 'Expected one distinct track');
  assert.equal(r.office.uniqueArtists, 1, 'Expected one distinct artist');
  assert.equal(r.office.queuers, 1, 'Expected only Ana to count as a queuer');
  assert.deepEqual(trackNames(r.office.topTracks), ['Before Cut'], 'Expected only the pre-cut-off track in topTracks');
  assert.equal(r.dataFrom, JUST_BEFORE, 'Expected dataFrom to be the only counted event');
});

// REQ-25 "ignored everywhere". Given Ana with ten queues before the cut-off and four at or after it, and Ben with only
// late queues, her personal figures cover the ten, and Ben has no personal section and is not counted in `of`.
// Code path: computeWrapped(opts.cutoffMs).people[].
test("REQ-25: a person's queues, share and rank ignore events at or after the cut-off", () => {
  const early = many(ANA, 10, { at: (i) => gmt(2026, 11, 30, 12, i) });
  const late = many(ANA, 4, { track: (i) => `Late ${i}`, at: (i) => CUTOFF + i * MINUTE });
  const benLate = many(BEN, 12, { at: (i) => CUTOFF + i * MINUTE });
  const r = run([...early, ...late, ...benLate], { cutoffMs: CUTOFF });
  assert.deepEqual(
    r.people.map((p) => p.userId),
    [ANA],
    'Expected only Ana: Ben has no queue before the cut-off'
  );
  const p = person(r, ANA);
  assert.deepEqual(
    [p.queues, p.trackQueues, p.share, p.rank, p.of],
    [10, 10, 1, 1, 1],
    'Expected 10 queues, full share, rank 1 of 1'
  );
  assert.deepEqual(
    trackNames(p.topTracks).some((n) => n.startsWith('Late')),
    false,
    "Expected no late track in Ana's top tracks"
  );
});

// REQ-25 "scores too, by completedAt". Given Ana's games completed just before the cut-off (ISO text) and at/after it
// (ms), only the early ones count towards the office summary and her own Queuedle summary.
// Code path: computeWrapped(opts.cutoffMs).office.queuedle and people[].queuedle.
test('REQ-25: Queuedle scores completed at or after the cut-off are ignored', () => {
  const scores = [
    score(ANA, 60, '2026-11-30T23:59:00Z'),
    score(ANA, 100, CUTOFF),
    score(ANA, 100, '2026-12-02T12:00:00Z'),
    score(BEN, 90, '2026-12-01T00:00:00Z'),
  ];
  const r = run(twoPeople(), { cutoffMs: CUTOFF }, new Map(), scores);
  assert.equal(r.office.queuedle?.games, 1, 'Expected one counted game (Ana at 23:59)');
  assert.equal(r.office.queuedle?.players, 1, "Expected one player: Ben's only game is at the cut-off");
  const q = person(r, ANA).queuedle;
  assert.deepEqual(q && [q.games, q.avg, q.best], [1, 60, 60], "Expected Ana's summary to cover only the 23:59 game");
  assert.equal(person(r, BEN).queuedle, null, 'Expected null queuedle for Ben: his game is at the cut-off');
});

// REQ-25 "ignored everywhere". Given only events and scores at or after the cut-off, nothing is counted at all.
// Code path: computeWrapped(opts.cutoffMs) dataFrom, office and people.
test('REQ-25: with every event and score at or after the cut-off the result is empty', () => {
  const r = run(many(ANA, 12, { at: (i) => CUTOFF + i * MINUTE }), { cutoffMs: CUTOFF }, new Map(), [
    score(ANA, 80, CUTOFF),
  ]);
  assert.deepEqual(
    [r.dataFrom, r.office.totalQueues, r.office.queuedle, r.people],
    [null, 0, null, []],
    'Expected an empty result'
  );
});

// REQ-25 "dataTo (= cutoffMs ?? null)". Given a cut-off, the result echoes it as dataTo.
// Code path: computeWrapped(opts.cutoffMs).dataTo.
test('REQ-25: dataTo echoes the cut-off', () => {
  assert.equal(run(many(ANA, 3), { cutoffMs: CUTOFF }).dataTo, CUTOFF, 'Expected dataTo to be the cut-off');
});

// REQ-25 "null when omitted". Given no cutoffMs, dataTo is null, including for empty input.
// Code path: computeWrapped().dataTo.
test('REQ-25: dataTo is null when no cut-off is given, and December still counts', () => {
  const r = run([ev(ANA, 'December Song', NAMES[0], gmt(2026, 12, 15, 12))]);
  assert.equal(r.dataTo, null, 'Expected dataTo to be null without a cut-off');
  assert.equal(r.office.totalQueues, 1, 'Expected the December queue to count when there is no cut-off');
  assert.equal(empty().dataTo, null, 'Expected dataTo to be null for empty input');
});

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
// REQ-26: Quiz questions have different answers
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════

// REQ-26 "greedy down the ranked tracks, skipping a track whose top queuer is already an answer". Given Ana topping
// the first three tracks, the quiz skips the second and third and goes on to the tracks Ben and Cara top.
// Code path: computeWrapped(...).office.quiz.
test('REQ-26: a track whose top queuer is already an answer is skipped', () => {
  const r = run([
    ...queuedBy('Q One', NAMES[0], { [ANA]: 5, [BEN]: 4, [CARA]: 3 }),
    ...queuedBy('Q Two', NAMES[1], { [ANA]: 5, [BEN]: 3, [DEV]: 2 }, NEUTRAL + 20 * MINUTE),
    ...queuedBy('Q Three', NAMES[2], { [ANA]: 4, [CARA]: 3, [DEV]: 2 }, NEUTRAL + 40 * MINUTE),
    ...queuedBy('Q Four', NAMES[3], { [BEN]: 3, [CARA]: 2, [DEV]: 2 }, NEUTRAL + 60 * MINUTE),
    ...queuedBy('Q Five', NAMES[4], { [CARA]: 3, [DEV]: 2, [ANA]: 1 }, NEUTRAL + 80 * MINUTE),
  ]);
  assert.deepEqual(trackNames(r.office.quiz.map((q) => q.track)), ['Q One', 'Q Four', 'Q Five']);
  assert.deepEqual(
    r.office.quiz.map((q) => q.answer),
    [ANA, BEN, CARA]
  );
});

// REQ-26 "fewer than 3 if not possible". Given one person topping every qualifying track, there is one question.
// Code path: computeWrapped(...).office.quiz.
test('REQ-26: the quiz has fewer than three questions when the answers cannot differ', () => {
  const r = run([
    ...queuedBy('Q One', NAMES[0], { [ANA]: 5, [BEN]: 4, [CARA]: 3 }),
    ...queuedBy('Q Two', NAMES[1], { [ANA]: 5, [BEN]: 3, [DEV]: 2 }, NEUTRAL + 20 * MINUTE),
    ...queuedBy('Q Three', NAMES[2], { [ANA]: 4, [CARA]: 3, [DEV]: 2 }, NEUTRAL + 40 * MINUTE),
  ]);
  assert.deepEqual(trackNames(r.office.quiz.map((q) => q.track)), ['Q One']);
});

// REQ-26 "choices = answer + two others who queued it, sorted". Given a kept question after a skip, its choices
// are still its own top three queuers in name order.
// Code path: computeWrapped(...).office.quiz[].choices.
test('REQ-26: choices of a later question are its own top three queuers, sorted', () => {
  const r = run([
    ...queuedBy('Q One', NAMES[0], { [ANA]: 5, [BEN]: 4, [CARA]: 3 }),
    ...queuedBy('Q Two', NAMES[1], { [ANA]: 5, [BEN]: 3, [DEV]: 2 }, NEUTRAL + 20 * MINUTE),
    ...queuedBy('Q Three', NAMES[2], { [ZED]: 4, [DEV]: 3, [CARA]: 2, [ANA]: 1 }, NEUTRAL + 40 * MINUTE),
  ]);
  assert.deepEqual(r.office.quiz[1]?.answer, ZED);
  assert.deepEqual(r.office.quiz[1]?.choices, [CARA, DEV, ZED]);
});

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
// REQ-27: Album artist fallback
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════

const SPRING = 'Spring Forward';

// REQ-27 "most common artist among in-year track events with the same albumId". Given an album queue with an empty
// artist and tracks of the same albumId by two artists (3 and 1), topAlbums takes the artist with 3.
// Code path: computeWrapped(...).office.topAlbums[].artist.
test('REQ-27: an empty album artist falls back to the most common artist on the same albumId', () => {
  const r = run([
    albumEv(ANA, SPRING, '', NEUTRAL, { albumId: 'al-1' }),
    ...many(BEN, 3, { artist: NAMES[1], extra: { album: SPRING, albumId: 'al-1' } }),
    ...many(CARA, 1, { artist: NAMES[2], track: 'Odd one', extra: { album: SPRING, albumId: 'al-1' } }),
  ]);
  assert.equal(r.office.topAlbums[0]?.artist, NAMES[1]);
});

// REQ-27 "without albumId, the same album name". Given no albumId anywhere, tracks with the same album name supply it.
// Code path: computeWrapped(...).office.topAlbums[].artist.
test('REQ-27: without an albumId the fallback matches on the album name', () => {
  const r = run([
    albumEv(ANA, SPRING, '', NEUTRAL),
    ...many(BEN, 2, { artist: NAMES[3], extra: { album: SPRING } }),
    ...many(CARA, 3, { artist: NAMES[4], track: 'Other album track', extra: { album: 'Something Else' } }),
  ]);
  assert.equal(r.office.topAlbums[0]?.artist, NAMES[3]);
});

// REQ-27 "else leave empty". Given no track event of that album, the artist stays empty.
// Code path: computeWrapped(...).office.topAlbums[].artist.
test('REQ-27: the album artist stays empty when no track supplies one', () => {
  const r = run([albumEv(ANA, SPRING, '', NEUTRAL, { albumId: 'al-1' }), ...many(BEN, 2, { artist: NAMES[1] })]);
  assert.equal(r.office.topAlbums[0]?.artist, '');
});

// REQ-27 "falls back only when empty". Given an album artist that is set, it is kept.
// Code path: computeWrapped(...).office.topAlbums[].artist.
test('REQ-27: a given album artist is kept', () => {
  const r = run([
    albumEv(ANA, SPRING, NAMES[0], NEUTRAL, { albumId: 'al-1' }),
    ...many(BEN, 3, { artist: NAMES[1], extra: { album: SPRING, albumId: 'al-1' } }),
  ]);
  assert.equal(r.office.topAlbums[0]?.artist, NAMES[0]);
});

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
// REQ-28: queuesByMonth
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════

/** Ana: Feb x2, April x1 (an album), Nov x1; Ben: Feb x1. */
function monthsFixture(): WrappedEvent[] {
  return [
    ev(ANA, 'M1', NAMES[0], gmt(2026, 2, 10, 12)),
    ev(ANA, 'M2', NAMES[0], gmt(2026, 2, 11, 12)),
    ev(BEN, 'M3', NAMES[1], gmt(2026, 2, 12, 12)),
    albumEv(ANA, 'M Album', NAMES[2], bst(4, 10, 12)),
    ev(ANA, 'M4', NAMES[0], gmt(2026, 11, 30, 23, 59)),
  ];
}

// REQ-28 "from the first data month to the cut-off month, zeros included". Given data from February and the
// 1 December cut-off, the list is 2026-02 to 2026-11 with zeros for the empty months; album queues count.
// Code path: computeWrapped(...).office.queuesByMonth.
test('REQ-28: queuesByMonth runs from the first data month to the cut-off month with zeros', () => {
  const r = run(monthsFixture(), { cutoffMs: CUTOFF });
  assert.deepEqual(
    r.office.queuesByMonth.map((m) => m.month),
    ['2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11']
  );
  assert.deepEqual(
    r.office.queuesByMonth.map((m) => m.queues),
    [3, 0, 1, 0, 0, 0, 0, 0, 0, 1]
  );
});

// REQ-28 "same month list" per person. Given Ana's 12 queues over the same data, her list has the office's months
// and her own counts.
// Code path: computeWrapped(...).people[].queuesByMonth.
test("REQ-28: a person's queuesByMonth has the office's months and their own counts", () => {
  const events = [...monthsFixture(), ...many(ANA, 8, { at: (i) => gmt(2026, 6, 1 + i, 12) })];
  const r = run(events, { cutoffMs: CUTOFF });
  const ana = person(r, ANA);
  assert.deepEqual(
    ana.queuesByMonth.map((m) => m.month),
    r.office.queuesByMonth.map((m) => m.month)
  );
  assert.deepEqual(
    ana.queuesByMonth.map((m) => m.queues),
    [2, 0, 1, 0, 8, 0, 0, 0, 0, 1]
  );
});

// REQ-28 "Anything that cannot be worked out is []". Given no events, the list is empty; with no cut-off it runs to
// the end of the year.
// Code path: computeWrapped(...).office.queuesByMonth.
test('REQ-28: queuesByMonth is empty with no events and ends in December with no cut-off', () => {
  assert.deepEqual(run([]).office.queuesByMonth, []);
  const r = run([ev(ANA, 'Solo', NAMES[0], gmt(2026, 10, 30, 12))]);
  assert.deepEqual(
    r.office.queuesByMonth.map((m) => m.month),
    ['2026-10', '2026-11', '2026-12']
  );
});

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
// REQ-29: artistRace
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════

/** Queues by `artist`: `n` distinct tracks on a day of a (GMT) month. */
function artistMonth(artist: string, n: number, month: number, day = 10): WrappedEvent[] {
  return Array.from({ length: n }, (_, i) => ev(ANA, `${artist} ${month}-${i}`, artist, gmt(2026, month, day, 12, i)));
}
const [A, B, C, D, E, F] = NAMES;

function raceFixture(): WrappedEvent[] {
  return [
    // Feb: A4 B2 C1 F1; Mar: B4 A1 D1; Apr: B3 C2 E2
    ...artistMonth(A, 4, 2),
    ...artistMonth(B, 2, 2),
    ...artistMonth(C, 1, 2),
    ...artistMonth(F, 1, 2),
    ...artistMonth(B, 4, 3),
    ...artistMonth(A, 1, 3),
    ...artistMonth(D, 1, 3),
    ...artistMonth(B, 3, 4, 20),
    ...artistMonth(C, 2, 4, 20),
    ...artistMonth(E, 2, 4, 20),
  ];
}

// REQ-29 "top 5 artists of the year ... months every month from dataFrom to the cut-off". Given six artists over
// Feb-Apr, the race has the year's top five in year order and the three months.
// Code path: computeWrapped(...).office.artistRace.
test('REQ-29: artistRace has the five top artists of the year and every month', () => {
  const race = run(raceFixture(), { cutoffMs: bst(5, 1, 0) }).office.artistRace;
  assert.ok(race);
  assert.deepEqual(race.months, ['2026-02', '2026-03', '2026-04']);
  assert.deepEqual(
    race.artists.map((a) => a.artist),
    [B, A, C, E, D]
  );
});

// REQ-29 "per month their rank among all artists by track queues, null when not queued that month; counts per month".
// Given the fixture, each artist's ranks cross and are null in months without a queue (ties by name).
// Code path: computeWrapped(...).office.artistRace.artists[].
test('REQ-29: artistRace ranks among all artists each month, null when absent, with counts', () => {
  const race = run(raceFixture(), { cutoffMs: bst(5, 1, 0) }).office.artistRace;
  assert.ok(race);
  const by = Object.fromEntries(race.artists.map((a) => [a.artist, a]));
  assert.deepEqual(
    [by[B].ranks, by[B].counts],
    [
      [2, 1, 1],
      [2, 4, 3],
    ]
  );
  assert.deepEqual(
    [by[A].ranks, by[A].counts],
    [
      [1, 2, null],
      [4, 1, 0],
    ]
  );
  assert.deepEqual(
    [by[C].ranks, by[C].counts],
    [
      [3, null, 2],
      [1, 0, 2],
    ]
  );
  assert.deepEqual(
    [by[E].ranks, by[E].counts],
    [
      [null, null, 3],
      [0, 0, 2],
    ]
  );
  assert.deepEqual(
    [by[D].ranks, by[D].counts],
    [
      [null, 3, null],
      [0, 1, 0],
    ]
  );
});

// REQ-29 "null when it cannot be worked out". Given no events or only album queues, there is no race.
// Code path: computeWrapped(...).office.artistRace.
test('REQ-29: artistRace is null when there are no track queues', () => {
  assert.equal(run([]).office.artistRace, null);
  assert.equal(run([albumEv(ANA, 'Only Album', NAMES[0], NEUTRAL)]).office.artistRace, null);
});

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
// REQ-30 to REQ-32: playlists
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════

const playlist = (r: WrappedResult, id: string) => r.office.playlists.find((p) => p.id === id);

// REQ-30 "office-top-100: up to 100 most-queued tracks". Given 105 tracks queued 1..105 times, the playlist has the
// 100 most queued, most first, with their ids and counts.
// Code path: computeWrapped(...).office.playlists[office-top-100].
test('REQ-30: office-top-100 holds the 100 most-queued tracks with their Sonos ids', () => {
  const events: WrappedEvent[] = [];
  for (let t = 1; t <= 105; t++) {
    for (let k = 0; k < t; k++) {
      events.push(
        ev(ANA, `Hit ${String(t).padStart(3, '0')}`, NAMES[t % 12], NEUTRAL + events.length * 1000, {
          serviceId: 'svc',
          accountId: 'acct',
        })
      );
    }
  }
  const pl = playlist(run(events), 'office-top-100');
  assert.ok(pl);
  assert.equal(pl.tracks.length, 100);
  assert.deepEqual(
    { uri: pl.tracks[0].uri, count: pl.tracks[0].count, s: pl.tracks[0].serviceId, a: pl.tracks[0].accountId },
    { uri: 'uri:Hit 105', count: 105, s: 'svc', a: 'acct' }
  );
  assert.equal(pl.tracks[99].count, 6);
});

// REQ-30 "most recent event for that track wins" for serviceId and accountId. Given two queues with different
// accounts, the later one's are used; a track with no uri is left out.
// Code path: computeWrapped(...).office.playlists[office-top-100].tracks[].
test('REQ-30: the most recent event supplies serviceId and accountId; tracks without a uri are left out', () => {
  const r = run([
    ev(ANA, 'Moved', A, NEUTRAL, { serviceId: 's1', accountId: 'a1' }),
    ev(BEN, 'Moved', A, NEUTRAL + MINUTE, { serviceId: 's2', accountId: 'a2' }),
    ev(BEN, 'No Uri', B, NEUTRAL + 2 * MINUTE, { uri: null }),
  ]);
  const pl = playlist(r, 'office-top-100');
  assert.ok(pl);
  assert.deepEqual(
    pl.tracks.map((t) => [t.trackName, t.serviceId, t.accountId]),
    [['Moved', 's2', 'a2']]
  );
});

// REQ-30 "Empty playlists are left out". Given no events, there are no playlists.
// Code path: computeWrapped(...).office.playlists.
test('REQ-30: with no events there are no playlists', () => {
  assert.deepEqual(run([]).office.playlists, []);
});

// REQ-31 "year-in-12: each month's most-queued track in month order; a repeat month takes its next best". Given X on
// top in Feb and Mar, the Mar slot takes Y; April has only X, which is used, so it gives nothing.
// Code path: computeWrapped(...).office.playlists[year-in-12].
test('REQ-31: year-in-12 takes each month top track, skipping one already used', () => {
  const at = (m: number, d: number) => gmt(2026, m, d, 12);
  const events = [
    ...Array.from({ length: 3 }, (_, i) => ev(ANA, 'X', A, at(2, 10 + i))),
    ev(BEN, 'Z', B, at(2, 20)),
    ...Array.from({ length: 3 }, (_, i) => ev(ANA, 'X', A, at(3, 10 + i))),
    ...Array.from({ length: 2 }, (_, i) => ev(BEN, 'Y', C, at(3, 20 + i))),
    ev(ANA, 'X', A, at(4, 10)),
  ];
  const pl = playlist(run(events), 'year-in-12');
  assert.ok(pl);
  assert.deepEqual(
    pl.tracks.map((t) => [t.trackName, t.count]),
    [
      ['X', 3],
      ['Y', 2],
    ]
  );
});

// REQ-32 "discoveries: the most-queued track of each introduced artist, up to 25, by othersQueues". Given artists
// Ana introduced (A, 3 by Ben) and Ben introduced (B, 2 by Ana), the playlist has each one's top track in that order.
// Code path: computeWrapped(...).office.playlists[discoveries].
test('REQ-32: discoveries holds the top track of each introduced artist, by othersQueues', () => {
  const t = (n: number) => NEUTRAL + n * MINUTE;
  const events = [
    ev(ANA, 'A first', A, t(0)),
    ev(BEN, 'B one', B, t(1)),
    ev(BEN, 'Hit A', A, t(2)),
    ev(BEN, 'Hit A', A, t(3)),
    ev(BEN, 'Minor A', A, t(4)),
    ev(ANA, 'B one', B, t(5)),
    ev(ANA, 'B one', B, t(6)),
  ];
  const pl = playlist(run(events, { introducedMin: 2 }), 'discoveries');
  assert.ok(pl);
  assert.deepEqual(
    pl.tracks.map((x) => [x.trackName, x.count]),
    [
      ['Hit A', 2],
      ['B one', 3],
    ]
  );
});

// REQ-32 "without the top-5 cap". Given six introduced artists, introductions holds five but the playlist six.
// Code path: computeWrapped(...).office.playlists[discoveries].
test('REQ-32: discoveries is not capped at the top five introductions', () => {
  const events: WrappedEvent[] = [];
  NAMES.slice(0, 6).forEach((artist, i) => {
    events.push(ev(ANA, `First ${i}`, artist, NEUTRAL + events.length * MINUTE));
    for (let k = 0; k < 2; k++) events.push(ev(BEN, `Second ${i}`, artist, NEUTRAL + events.length * MINUTE));
  });
  const r = run(events, { introducedMin: 2 });
  assert.equal(r.office.introductions.length, 5);
  assert.equal(playlist(r, 'discoveries')?.tracks.length, 6);
  assert.equal(playlist(run(events), 'discoveries'), undefined, 'Expected no discoveries under the default minimum');
});
