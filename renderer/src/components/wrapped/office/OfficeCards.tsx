import type { CSSProperties } from 'react';
import { PersonName } from '../../common/PersonName';
import { UserAvatar } from '../../common/UserAvatar';
import { ArtThumb } from '../primitives/ArtThumb';
import { CardShell } from '../primitives/CardShell';
import { CountUp } from '../primitives/CountUp';
import { pick } from '../primitives/copyUtils';
import { Reveal } from '../primitives/Reveal';
import { staggerStyle } from '../primitives/stagger';
import { approxHours, formatCount, hourLabel, monthName, weekdayName } from '../primitives/format';
import p from '../primitives/primitives.module.css';
import {
  BUSIEST_LINES,
  FIRST_SONG_LINES,
  INTRODUCED_LINES,
  MONTHS_LINES,
  OFFICE_JOKES,
  OFFICE_LABELS,
  POSTER_MOTTOS,
  TOP_ALBUMS_LINES,
  TOP_ARTISTS_LINES,
  TOP_TRACKS_LINES,
  TOTALS_LINES,
} from '../wrappedCopy';
import {
  DepartureBoard,
  BoardRow,
  LedCounter,
  Noticeboard,
  PostIt,
  Receipt,
  ReceiptBarcode,
  ReceiptLine,
  ReceiptNote,
  ReceiptRule,
  ReceiptTitle,
  SplitFlap,
  Stamp,
} from '../retro';
import styles from './office.module.css';

interface Motion {
  active: boolean;
  reducedMotion: boolean;
}

function Person({ name }: { name: string }) {
  return (
    <span className={p.chip}>
      <UserAvatar name={name} className={p.avatar} />
      <PersonName name={name} />
    </span>
  );
}

/** The card's office joke, printed in a dashed-border strip. */
function Joke({ list, seed }: { list: readonly string[]; seed: string }) {
  return <p className={styles.joke}>{pick(list, `${seed}joke`)}</p>;
}

const TONES = ['yellow', 'pink', 'green'] as const;

// ── Totals: a till receipt and a vending-machine display ─────────────────────────────────────────────────────

export function TotalsCard({
  office,
  since,
  seed,
  active,
  reducedMotion,
}: { office: OfficeWrapped; since: string | null; seed: string } & Motion) {
  const hours = office.airtimeMs != null ? approxHours(office.airtimeMs) : null;
  return (
    <CardShell kicker="The big picture" heading="This office queued" sub={pick(TOTALS_LINES, seed)} centered>
      <LedCounter value={office.totalQueues} label="Selection: queues" active={active} reducedMotion={reducedMotion} />
      <p className={p.sub}>songs, albums and bits of everything in between</p>
      <Receipt active={active} reducedMotion={reducedMotion}>
        <ReceiptTitle>TrueTunes plc</ReceiptTitle>
        <ReceiptNote>Till 3 · open late</ReceiptNote>
        <ReceiptRule />
        <ReceiptLine label="Different tracks" value={formatCount(office.uniqueTracks)} index={0} />
        <ReceiptLine label="Different artists" value={formatCount(office.uniqueArtists)} index={1} />
        <ReceiptLine label="Hands on the aux" value={formatCount(office.queuers)} index={2} />
        {hours && (
          <ReceiptLine label={`Of music (${hours.unit})`} value={`about ${formatCount(hours.value)}`} index={3} />
        )}
        <ReceiptLine label="Requests to turn it down" value="0" index={4} />
        <ReceiptRule />
        <ReceiptLine label="Total" value="ONE HEADACHE" strong index={5} />
        {since && <ReceiptNote>Covers {since}: that is the stretch our records cover.</ReceiptNote>}
        <ReceiptNote>{pick(OFFICE_JOKES.totals, `${seed}joke`)}</ReceiptNote>
        <ReceiptBarcode />
      </Receipt>
    </CardShell>
  );
}

// ── First song: clocking in ──────────────────────────────────────────────────────────────────────────────────

function clockTime(ts: number): string {
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Europe/London',
  }).format(ts);
}
function clockDate(ts: number): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Europe/London',
  }).format(ts);
}

export function FirstSongCard({
  first,
  seed,
  active = true,
  reducedMotion = true,
}: { first: NonNullable<OfficeWrapped['firstSong']>; seed: string } & Partial<Motion>) {
  const anim = active && !reducedMotion;
  return (
    <CardShell
      kicker="Where it all began"
      heading="The first song of the year"
      sub={pick(FIRST_SONG_LINES, seed)}
      centered
    >
      <div className={styles.clockCard}>
        <p className={styles.clockHead}>First in · clock card</p>
        <div className={styles.clockBody}>
          <ArtThumb imageUrl={first.imageUrl} big />
          <div className={styles.clockText}>
            <p className={p.name}>{first.trackName}</p>
            <p className={p.meta}>{first.artist}</p>
            <Person name={first.userId} />
          </div>
        </div>
        <dl className={styles.clockTimes}>
          <div>
            <dt>Date</dt>
            <dd>{clockDate(first.timestamp)}</dd>
          </div>
          <div>
            <dt>Clocked in</dt>
            <dd>{clockTime(first.timestamp)}</dd>
          </div>
        </dl>
        <Stamp tone="red" animate={anim} className={styles.clockStamp}>
          IN {clockTime(first.timestamp)}
        </Stamp>
      </div>
      <Joke list={OFFICE_JOKES.firstSong} seed={seed} />
    </CardShell>
  );
}

// ── Top tracks: the departures board ─────────────────────────────────────────────────────────────────────────

export function TopTracksCard({
  tracks,
  seed,
  active = true,
  reducedMotion = true,
}: { tracks: RankedTrack[]; seed: string } & Partial<Motion>) {
  return (
    <CardShell kicker="Top 5" heading="The office's top tracks" sub={pick(TOP_TRACKS_LINES, seed)}>
      <DepartureBoard title="Departures · top 5" now={tracks[0] ? `NOW BOARDING: ${tracks[0].trackName}` : undefined}>
        {tracks.map((t, i) => (
          <BoardRow
            key={`${t.trackName}-${t.artist}`}
            rank={i + 1}
            art={<ArtThumb imageUrl={t.imageUrl} />}
            text={t.trackName}
            meta={t.artist}
            gate={
              <>
                <span aria-hidden="true">GATE {formatCount(t.count)}</span>
                <span className={styles.srOnly}>{formatCount(t.count)} queues</span>
              </>
            }
            active={active}
            reducedMotion={reducedMotion}
          />
        ))}
      </DepartureBoard>
      <Joke list={OFFICE_JOKES.topTracks} seed={seed} />
    </CardShell>
  );
}

// ── Top artists: the Post-it wall ────────────────────────────────────────────────────────────────────────────

const TILTS = [-2.2, 1.8, 1.4, -1.6, 2.4];

export function TopArtistsCard({
  artists,
  seed,
  active = true,
  reducedMotion = true,
}: { artists: RankedArtist[]; seed: string } & Partial<Motion>) {
  return (
    <CardShell kicker="Top 5" heading="The office's top artists" sub={pick(TOP_ARTISTS_LINES, seed)}>
      <Noticeboard>
        {artists.map((a, i) => (
          <PostIt
            key={a.artist}
            tone={TONES[i % 3]}
            tilt={TILTS[i % TILTS.length]}
            animate={active && !reducedMotion}
            index={i}
            className={styles.note}
          >
            <span className={styles.noteRank}>#{i + 1}</span>
            <ArtThumb imageUrl={a.imageUrl} round />
            <span className={styles.noteName}>{a.artist}</span>
            <span className={styles.noteCount} aria-label={`${a.count} queues`}>
              {formatCount(a.count)} queues
            </span>
          </PostIt>
        ))}
      </Noticeboard>
      <Joke list={OFFICE_JOKES.topArtists} seed={seed} />
    </CardShell>
  );
}

// ── Top albums: lever-arch files in the in-tray ──────────────────────────────────────────────────────────────

const SPINES = [styles.spine0, styles.spine1, styles.spine2, styles.spine3, styles.spine4];

export function TopAlbumsCard({ albums, seed }: { albums: RankedAlbum[]; seed: string }) {
  return (
    <CardShell kicker="Top 5" heading="The office's top albums" sub={pick(TOP_ALBUMS_LINES, seed)}>
      <div className={styles.tray}>
        <p className={styles.trayLabel}>In tray · top 5 files</p>
        <ol className={styles.files}>
          {albums.map((a, i) => (
            <li
              key={`${a.album}-${a.artist}`}
              className={`${styles.file} ${SPINES[i % SPINES.length]} ${p.stagger}`}
              style={staggerStyle(i)}
            >
              <span className={styles.fileHole} aria-hidden="true" />
              <span className={styles.fileLabel}>
                <span className={styles.fileRank}>{i + 1}</span>
                <ArtThumb imageUrl={a.imageUrl} />
                <span className={p.text}>
                  <span className={p.name}>{a.album}</span>
                  <span className={styles.fileMeta}>{a.artist}</span>
                </span>
                <span className={styles.fileCount} aria-label={`${a.count} queues`}>
                  {formatCount(a.count)}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </div>
      <Joke list={OFFICE_JOKES.topAlbums} seed={seed} />
    </CardShell>
  );
}

// ── Busiest time: the meeting-room booking sheet ─────────────────────────────────────────────────────────────

export function BusiestCard({
  busiest,
  seed,
  active,
  reducedMotion,
}: { busiest: NonNullable<OfficeWrapped['busiest']>; seed: string } & Motion) {
  const day = `${weekdayName(busiest.weekday)}s`;
  return (
    <CardShell kicker="Peak hour" heading="The office is busiest on" sub={pick(BUSIEST_LINES, seed)} centered>
      <div className={styles.sheet}>
        <p className={styles.sheetHead}>Meeting room 1 · the Aux Cord Suite</p>
        <dl className={styles.sheetRows}>
          <div>
            <dt>Day</dt>
            <dd>
              <SplitFlap text={day} label={day} size="md" active={active} reducedMotion={reducedMotion} />
            </dd>
          </div>
          <div>
            <dt>Time</dt>
            <dd>at {hourLabel(busiest.hour)}</dd>
          </div>
          <div>
            <dt>Booked by</dt>
            <dd>Everyone</dd>
          </div>
          <div>
            <dt>Queues</dt>
            <dd>
              <CountUp value={busiest.queues} active={active} reducedMotion={reducedMotion} /> in that one hour of the
              week
            </dd>
          </div>
        </dl>
        <Stamp tone="red" animate={active && !reducedMotion} className={styles.sheetStamp}>
          Double booked
        </Stamp>
      </div>
      <Joke list={OFFICE_JOKES.busiest} seed={seed} />
    </CardShell>
  );
}

// ── Months: the wall planner ─────────────────────────────────────────────────────────────────────────────────

export function MonthsCard({ months, seed }: { months: MonthTop[]; seed: string }) {
  const max = Math.max(...months.map((m) => m.queues));
  const year = months[0]?.month.slice(0, 4) ?? '';
  return (
    <CardShell kicker="Month by month" heading="Who ruled each month" sub={pick(MONTHS_LINES, seed)}>
      <div className={styles.planner}>
        <p className={styles.plannerHead}>{year} wall planner</p>
        <ul className={styles.months}>
          {months.map((m, i) => (
            <li
              key={m.month}
              className={`${styles.monthCell} ${m.queues === max ? styles.monthTop : ''}`}
              style={{ '--i': i } as CSSProperties}
            >
              <span className={styles.monthName}>{monthName(m.month)}</span>
              <span className={styles.monthArtist}>{m.topArtist ?? 'A mixed bag'}</span>
              <span className={styles.monthCount} aria-label={`${m.queues} queues`}>
                {formatCount(m.queues)}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <Joke list={OFFICE_JOKES.months} seed={seed} />
    </CardShell>
  );
}

// ── Introduced by: new starter welcome cards ─────────────────────────────────────────────────────────────────

export function IntroducedCard({ intros, seed }: { intros: Introduction[]; seed: string }) {
  return (
    <CardShell kicker="Introduced by" heading="Who brought these to the party" sub={pick(INTRODUCED_LINES, seed)}>
      <ul className={p.list}>
        {intros.map((i, n) => (
          <li key={i.artist} className={`${styles.starter} ${p.stagger}`} style={staggerStyle(n)}>
            <span className={styles.starterBand}>Welcome, new starter</span>
            <span className={styles.starterBody}>
              <ArtThumb imageUrl={i.imageUrl} round />
              <span className={p.text}>
                <span className={p.name}>{i.artist}</span>
                <span className={styles.starterMeta}>
                  first queued by <PersonName name={i.firstBy} />
                </span>
              </span>
              <span className={styles.starterCount} aria-label={`${i.othersQueues} queues by everyone else`}>
                {formatCount(i.othersQueues)}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <Joke list={OFFICE_JOKES.introduced} seed={seed} />
    </CardShell>
  );
}

// ── Office label: the motivational poster ────────────────────────────────────────────────────────────────────

export function OfficeLabelCard({
  label,
  seed,
  reducedMotion,
}: { label: OfficeLabelId; seed: string } & Partial<Motion>) {
  const copy = OFFICE_LABELS[label];
  return (
    <CardShell kicker="Your office is..." heading="The verdict" centered>
      <Reveal prompt="Tap to see what this office is" reducedMotion={!!reducedMotion} seed={label}>
        <figure className={styles.poster}>
          <div className={styles.posterMat}>
            <span className={styles.posterEmoji} aria-hidden="true">
              {copy.emoji}
            </span>
            <figcaption className={styles.posterTitle}>{copy.title}</figcaption>
            <p className={styles.posterMotto}>{pick(POSTER_MOTTOS, `${seed}${label}`)}</p>
          </div>
        </figure>
        <p className={p.sub}>{pick(copy.lines, seed)}</p>
        <Joke list={OFFICE_JOKES.label} seed={seed} />
      </Reveal>
    </CardShell>
  );
}
