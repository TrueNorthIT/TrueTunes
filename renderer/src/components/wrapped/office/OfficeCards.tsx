import { useContext, useState } from 'react';
import { PersonName } from '../../common/PersonName';
import { UserAvatar } from '../../common/UserAvatar';
import { ArtThumb } from '../primitives/ArtThumb';
import { Burst } from '../primitives/Burst';
import { CardShell } from '../primitives/CardShell';
import { CountUp } from '../primitives/CountUp';
import { pick } from '../primitives/copyUtils';
import { Reveal } from '../primitives/Reveal';
import { staggerStyle } from '../primitives/stagger';
import {
  approxHours,
  durationLabel,
  formatCount,
  hourLabel,
  monthName,
  weekdayName,
} from '../primitives/format';
import p from '../primitives/primitives.module.css';
import {
  AWARDS,
  BUSIEST_LINES,
  FIRST_SONG_LINES,
  INTRODUCED_LINES,
  MONTHS_LINES,
  OFFICE_LABELS,
  QUEUEDLE_LINES,
  QUIZ_PROMPTS,
  QUIZ_RIGHT,
  QUIZ_WRONG,
  TOP_ALBUMS_LINES,
  TOP_ARTISTS_LINES,
  TOP_TRACKS_LINES,
  TOTALS_LINES,
  type AwardId,
} from '../wrappedCopy';
import { QuizAnswers } from './quizAnswers';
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

// ── Totals ───────────────────────────────────────────────────────────────────────────────────────────────────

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
      <span className={`${p.bigNumber} ${p.pop}`}>
        <CountUp value={office.totalQueues} active={active} reducedMotion={reducedMotion} />
      </span>
      <p className={p.sub}>songs, albums and bits of everything in between</p>
      <div className={p.statGrid}>
        <div className={`${p.stat} ${p.stagger}`} style={staggerStyle(0)}>
          <span className={p.statValue}>{formatCount(office.uniqueTracks)}</span>
          <span className={p.statLabel}>different tracks</span>
        </div>
        <div className={`${p.stat} ${p.stagger}`} style={staggerStyle(1)}>
          <span className={p.statValue}>{formatCount(office.uniqueArtists)}</span>
          <span className={p.statLabel}>different artists</span>
        </div>
        <div className={`${p.stat} ${p.stagger}`} style={staggerStyle(2)}>
          <span className={p.statValue}>{formatCount(office.queuers)}</span>
          <span className={p.statLabel}>people with their hands on the aux</span>
        </div>
        {hours && (
          <div className={`${p.stat} ${p.stagger}`} style={staggerStyle(3)}>
            <span className={p.statValue}>about {formatCount(hours.value)}</span>
            <span className={p.statLabel}>{hours.unit} of music</span>
          </div>
        )}
      </div>
      {since && <p className={p.note}>Covers {since}: that is the stretch our records cover.</p>}
    </CardShell>
  );
}

// ── First song ───────────────────────────────────────────────────────────────────────────────────────────────

export function FirstSongCard({ first, seed }: { first: NonNullable<OfficeWrapped['firstSong']>; seed: string }) {
  return (
    <CardShell kicker="Where it all began" heading="The first song of the year" sub={pick(FIRST_SONG_LINES, seed)} centered>
      <span className={p.pop}>
        <ArtThumb imageUrl={first.imageUrl} big />
      </span>
      <div className={p.rise}>
        <p className={p.name}>{first.trackName}</p>
        <p className={p.meta}>{first.artist}</p>
      </div>
      <span className={p.stagger} style={staggerStyle(1)}>
        <Person name={first.userId} />
      </span>
    </CardShell>
  );
}

// ── Ranked lists ─────────────────────────────────────────────────────────────────────────────────────────────

interface Row {
  key: string;
  title: string;
  sub?: string;
  imageUrl: string | null;
  count: number;
  round?: boolean;
}

function RankedList({ rows, unit }: { rows: Row[]; unit: string }) {
  return (
    <ol className={p.list}>
      {rows.map((r, i) => (
        <li key={r.key} className={`${p.row} ${i === 0 ? p.rowFirst : ''} ${p.stagger}`} style={staggerStyle(i)}>
          <span className={p.rank}>{i + 1}</span>
          <ArtThumb imageUrl={r.imageUrl} round={r.round} />
          <span className={p.text}>
            <span className={p.name}>{r.title}</span>
            {r.sub && <span className={p.meta}>{r.sub}</span>}
          </span>
          <span className={p.count} aria-label={`${r.count} ${unit}`}>
            {formatCount(r.count)}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function TopTracksCard({ tracks, seed }: { tracks: RankedTrack[]; seed: string }) {
  return (
    <CardShell kicker="Top 5" heading="The office's top tracks" sub={pick(TOP_TRACKS_LINES, seed)}>
      <RankedList
        unit="queues"
        rows={tracks.map((t) => ({ key: `${t.trackName}-${t.artist}`, title: t.trackName, sub: t.artist, imageUrl: t.imageUrl, count: t.count }))}
      />
    </CardShell>
  );
}

export function TopArtistsCard({ artists, seed }: { artists: RankedArtist[]; seed: string }) {
  return (
    <CardShell kicker="Top 5" heading="The office's top artists" sub={pick(TOP_ARTISTS_LINES, seed)}>
      <RankedList
        unit="queues"
        rows={artists.map((a) => ({ key: a.artist, title: a.artist, imageUrl: a.imageUrl, count: a.count, round: true }))}
      />
    </CardShell>
  );
}

export function TopAlbumsCard({ albums, seed }: { albums: RankedAlbum[]; seed: string }) {
  return (
    <CardShell kicker="Top 5" heading="The office's top albums" sub={pick(TOP_ALBUMS_LINES, seed)}>
      <RankedList
        unit="queues"
        rows={albums.map((a) => ({ key: `${a.album}-${a.artist}`, title: a.album, sub: a.artist, imageUrl: a.imageUrl, count: a.count }))}
      />
    </CardShell>
  );
}

// ── Busiest time ─────────────────────────────────────────────────────────────────────────────────────────────

export function BusiestCard({
  busiest,
  seed,
  active,
  reducedMotion,
}: { busiest: NonNullable<OfficeWrapped['busiest']>; seed: string } & Motion) {
  return (
    <CardShell kicker="Peak hour" heading="The office is busiest on" sub={pick(BUSIEST_LINES, seed)} centered>
      <span className={`${p.bigNumber} ${p.pop}`}>{weekdayName(busiest.weekday)}s</span>
      <p className={`${p.heading} ${p.rise}`}>
        at {hourLabel(busiest.hour)}
      </p>
      <p className={p.sub}>
        <CountUp value={busiest.queues} active={active} reducedMotion={reducedMotion} /> queues in that one hour of the week
      </p>
    </CardShell>
  );
}

// ── Months ───────────────────────────────────────────────────────────────────────────────────────────────────

export function MonthsCard({ months, seed }: { months: MonthTop[]; seed: string }) {
  const max = Math.max(...months.map((m) => m.queues));
  return (
    <CardShell kicker="Month by month" heading="Who ruled each month" sub={pick(MONTHS_LINES, seed)}>
      <ul className={`${p.list} ${styles.months}`}>
        {months.map((m, i) => (
          <li key={m.month} className={`${p.row} ${styles.monthRow} ${p.stagger}`} style={staggerStyle(i)}>
            <span className={styles.monthName}>{monthName(m.month)}</span>
            <span className={p.text}>
              <span className={p.name}>{m.topArtist ?? 'A mixed bag'}</span>
              <span className={styles.bar} style={{ width: `${Math.max(6, (m.queues / max) * 100)}%` }} aria-hidden="true" />
            </span>
            <span className={p.count} aria-label={`${m.queues} queues`}>
              {formatCount(m.queues)}
            </span>
          </li>
        ))}
      </ul>
    </CardShell>
  );
}

// ── Introduced by ────────────────────────────────────────────────────────────────────────────────────────────

export function IntroducedCard({ intros, seed }: { intros: Introduction[]; seed: string }) {
  return (
    <CardShell kicker="Introduced by" heading="Who brought these to the party" sub={pick(INTRODUCED_LINES, seed)}>
      <ul className={p.list}>
        {intros.map((i, n) => (
          <li key={i.artist} className={`${p.row} ${p.stagger}`} style={staggerStyle(n)}>
            <ArtThumb imageUrl={i.imageUrl} round />
            <span className={p.text}>
              <span className={p.name}>{i.artist}</span>
              <span className={p.meta}>
                first queued by <PersonName name={i.firstBy} />
              </span>
            </span>
            <span className={p.count} aria-label={`${i.othersQueues} queues by everyone else`}>
              {formatCount(i.othersQueues)}
            </span>
          </li>
        ))}
      </ul>
    </CardShell>
  );
}

// ── Office label ─────────────────────────────────────────────────────────────────────────────────────────────

export function OfficeLabelCard({ label, seed, reducedMotion }: { label: OfficeLabelId; seed: string } & Partial<Motion>) {
  const copy = OFFICE_LABELS[label];
  return (
    <CardShell kicker="Your office is..." heading="The verdict" centered>
      <Reveal prompt="Tap to see what this office is" reducedMotion={!!reducedMotion} seed={label}>
        <span className={p.emoji} aria-hidden="true">
          {copy.emoji}
        </span>
        <p className={p.heading}>{copy.title}</p>
        <p className={p.sub}>{pick(copy.lines, seed)}</p>
      </Reveal>
    </CardShell>
  );
}

// ── Awards ───────────────────────────────────────────────────────────────────────────────────────────────────

export function awardFigure(id: AwardId, a: PersonAward): string {
  switch (id) {
    case 'earworm':
      return `${a.track?.count ?? a.value} times`;
    case 'earlyBird':
    case 'nightOwl':
      return hourLabel(Math.round(a.value));
    case 'longestTrack':
    case 'shortestTrack':
      return durationLabel(a.value);
    case 'mostExplicit':
      return `${Math.round(a.value)}%`;
  }
}

export function AwardCard({ id, award, seed, active }: { id: AwardId; award: PersonAward; seed: string; active: boolean }) {
  const copy = AWARDS[id];
  const line = pick(copy.lines, seed)({
    who: award.userId,
    figure: awardFigure(id, award),
    trackName: award.track?.trackName,
    artist: award.track?.artist,
  });
  return (
    <CardShell kicker="Office awards" heading={copy.title} sub={copy.rule} centered>
      <div className={styles.awardStage}>
        <span className={`${p.emoji} ${p.pop}`} aria-hidden="true">
          {copy.emoji}
        </span>
        <Burst fire={active} seed={id} />
      </div>
      {award.track && (
        <div className={`${p.row} ${p.stagger}`} style={staggerStyle(0)}>
          <ArtThumb imageUrl={award.track.imageUrl} />
          <span className={p.text}>
            <span className={p.name}>{award.track.trackName}</span>
            <span className={p.meta}>{award.track.artist}</span>
          </span>
        </div>
      )}
      <span className={`${p.stagger}`} style={staggerStyle(1)}>
        <Person name={award.userId} />
      </span>
      <p className={`${p.sub} ${p.stagger}`} style={staggerStyle(2)}>
        {line}
      </p>
    </CardShell>
  );
}

// ── Quiz ─────────────────────────────────────────────────────────────────────────────────────────────────────

export function QuizCard({ id, question, seed, active }: { id: string; question: QuizQuestion; seed: string; active: boolean }) {
  const shared = useContext(QuizAnswers);
  const [local, setLocal] = useState<string | null>(null);
  const picked = shared?.answers[id] ?? local;
  const right = picked != null && picked === question.answer;
  const choose = (c: string) => {
    if (picked != null) return;
    setLocal(c);
    shared?.set(id, c);
  };
  return (
    <CardShell kicker="Quiz time" heading={pick(QUIZ_PROMPTS, seed)} centered>
      <div className={styles.quizStage}>
        <ArtThumb imageUrl={question.track.imageUrl} big />
        <Burst fire={right && active} seed={id} />
      </div>
      <div>
        <p className={p.name}>{question.track.trackName}</p>
        <p className={p.meta}>{question.track.artist}</p>
      </div>
      <div className={styles.choices} role="group" aria-label="Pick who queued it">
        {question.choices.map((c) => {
          const state = picked == null ? '' : c === question.answer ? styles.right : c === picked ? styles.wrong : styles.dim;
          return (
            <button
              key={c}
              type="button"
              className={`${styles.choice} ${state}`}
              disabled={picked != null}
              aria-pressed={picked === c}
              onClick={() => choose(c)}
            >
              <UserAvatar name={c} className={p.avatar} />
              <span className={styles.choiceName}>{c}</span>
              {picked != null && c === question.answer && <span aria-hidden="true">✓</span>}
              {picked === c && c !== question.answer && <span aria-hidden="true">✗</span>}
            </button>
          );
        })}
      </div>
      {picked != null && (
        <p className={`${p.sub} ${p.pop}`} role="status">
          {right
            ? `${pick(QUIZ_RIGHT, `${seed}${id}`)} (${question.answer} it was.)`
            : pick(QUIZ_WRONG, `${seed}${id}`).replace('{who}', question.answer)}
        </p>
      )}
    </CardShell>
  );
}

// ── Queuedle ─────────────────────────────────────────────────────────────────────────────────────────────────

export function QueuedleCard({ q, seed, active, reducedMotion }: { q: QueuedleSummary; seed: string } & Motion) {
  return (
    <CardShell kicker="Queuedle" heading="The Queuedle year" sub={pick(QUEUEDLE_LINES, seed)} centered>
      <div className={p.statGrid}>
        <div className={`${p.stat} ${p.stagger}`} style={staggerStyle(0)}>
          <span className={p.statValue}>
            <CountUp value={q.games} active={active} reducedMotion={reducedMotion} />
          </span>
          <span className={p.statLabel}>games played</span>
        </div>
        <div className={`${p.stat} ${p.stagger}`} style={staggerStyle(1)}>
          <span className={p.statValue}>{formatCount(q.players)}</span>
          <span className={p.statLabel}>players</span>
        </div>
      </div>
      {q.champion && (
        <div className={`${styles.champion} ${p.stagger}`} style={staggerStyle(2)}>
          <span className={p.emoji} aria-hidden="true">
            👑
          </span>
          <p className={p.kicker}>Champion</p>
          <Person name={q.champion.userName} />
          <p className={p.sub}>
            averaging {Math.round(q.champion.avg)} over {formatCount(q.champion.games)} games
          </p>
          <Burst fire={active} seed="queuedle" />
        </div>
      )}
    </CardShell>
  );
}
