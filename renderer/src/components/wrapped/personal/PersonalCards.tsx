import { useEffect, useState } from 'react';
import { UserAvatar } from '../../common/UserAvatar';
import type { CardProps } from '../cardTypes';
import { ArtThumb } from '../primitives/ArtThumb';
import { Burst } from '../primitives/Burst';
import { CardShell } from '../primitives/CardShell';
import { CountUp } from '../primitives/CountUp';
import { monthName, ordinal, percentLabel } from '../primitives/format';
import { bestDateLabel, rankLabel } from './personalFormat';
import primitives from '../primitives/primitives.module.css';
import { staggerStyle } from '../primitives/stagger';
import {
  introducedSub,
  labelBlurb,
  labelInfo,
  labelTeaser,
  monthsSub,
  notEnoughCopy,
  queuedleSub,
  requeuedSub,
  topArtistsSub,
  topTracksSub,
  totalsSub,
  twinSub,
} from './personalCopy';
import styles from './personal.module.css';

interface SeedProps extends CardProps {
  /** userId + card id, for stable copy variants. */
  seed: string;
}

/** The queue count beside a row: "24×", read out as "24 queues". */
function QueueCount({ n }: { n: number }) {
  return (
    <span className={primitives.count}>
      {n}
      <span aria-hidden="true">×</span>
      <span className={primitives.srOnly}> queues</span>
    </span>
  );
}

export function NotEnoughCard({ seed, minQueues }: { seed: string; minQueues: number | null }) {
  const { heading, sub } = notEnoughCopy(seed, minQueues);
  return (
    <CardShell centered kicker="Your year" heading={heading} sub={sub}>
      <span className={`${styles.labelEmoji} ${primitives.pop}`} aria-hidden="true">
        🎧
      </span>
    </CardShell>
  );
}

export function TotalsCard({ me, period, seed, active, reducedMotion }: SeedProps & { me: PersonWrapped; period: string | null }) {
  return (
    <CardShell centered kicker="Your numbers" heading="You queued" sub={totalsSub(seed, me.rank, me.of)}>
      <div className={styles.stage}>
        <Burst fire={active && me.rank === 1 && me.of > 1} seed={seed} />
        <CountUp
          className={`${primitives.bigNumber} ${primitives.pop}`}
          value={me.queues}
          active={active}
          reducedMotion={reducedMotion}
        />
        <p className={primitives.note}>songs{period ? (/^(since|up to)/.test(period) ? `, counted ${period}` : `. Covers ${period}.`) : ''}</p>
      </div>
      <div className={primitives.statGrid}>
        <div className={`${primitives.stat} ${primitives.stagger}`} style={staggerStyle(0)}>
          <span className={primitives.statValue}>{percentLabel(me.share)}</span>
          <span className={primitives.statLabel}>of everything the office queued</span>
        </div>
        <div className={`${primitives.stat} ${primitives.stagger}`} style={staggerStyle(1)}>
          <span className={primitives.statValue}>
            {rankLabel(me.rank, me.of)}
          </span>
          <span className={primitives.statLabel}>on the leaderboard</span>
        </div>
      </div>
    </CardShell>
  );
}

export function TopTracksCard({ me, seed }: SeedProps & { me: PersonWrapped }) {
  const first = me.topTracks[0];
  return (
    <CardShell kicker="Your top tracks" heading="On repeat" sub={topTracksSub(seed, first.count, first.trackName)}>
      <ol className={primitives.list}>
        {me.topTracks.map((t, i) => (
          <li
            key={`${t.trackName}:${t.artist}`}
            className={`${primitives.row} ${i === 0 ? primitives.rowFirst : ''} ${primitives.stagger}`}
            style={staggerStyle(i)}
          >
            <span className={primitives.rank}>{i + 1}</span>
            <ArtThumb imageUrl={t.imageUrl} />
            <span className={primitives.text}>
              <span className={primitives.name} title={t.trackName}>
                {t.trackName}
              </span>
              <span className={primitives.meta} title={t.artist}>
                {t.artist}
              </span>
            </span>
            <QueueCount n={t.count} />
          </li>
        ))}
      </ol>
    </CardShell>
  );
}

export function TopArtistsCard({ me, seed }: SeedProps & { me: PersonWrapped }) {
  const first = me.topArtists[0];
  return (
    <CardShell kicker="Your top artists" heading="Your people" sub={topArtistsSub(seed, first.count, first.artist)}>
      <ol className={primitives.list}>
        {me.topArtists.map((a, i) => (
          <li
            key={a.artist}
            className={`${primitives.row} ${i === 0 ? primitives.rowFirst : ''} ${primitives.stagger}`}
            style={staggerStyle(i)}
          >
            <span className={primitives.rank}>{i + 1}</span>
            <ArtThumb imageUrl={a.imageUrl} round />
            <span className={primitives.text}>
              <span className={primitives.name} title={a.artist}>
                {a.artist}
              </span>
            </span>
            <QueueCount n={a.count} />
          </li>
        ))}
      </ol>
    </CardShell>
  );
}

export function RequeuedCard({ track, seed, active, reducedMotion }: SeedProps & { track: RankedTrack }) {
  return (
    <CardShell centered kicker="Most re-queued" heading="You could not let go" sub={requeuedSub(seed, track.count)}>
      <div className={`${styles.stage} ${styles.hero}`}>
        <Burst fire={active} seed={seed} count={18} />
        <span className={primitives.pop}>
          <ArtThumb imageUrl={track.imageUrl} big />
        </span>
        <span className={styles.heroTitle}>{track.trackName}</span>
        <span className={styles.heroMeta}>{track.artist}</span>
        <p className={styles.heroCount}>
          <CountUp value={track.count} active={active} reducedMotion={reducedMotion} />
          <span aria-hidden="true">×</span>
          <span className={primitives.srOnly}> times</span>
        </p>
      </div>
    </CardShell>
  );
}

export function IntroducedCard({ items, seed }: SeedProps & { items: Introduction[] }) {
  return (
    <CardShell kicker="Artists you introduced" heading="You got there first" sub={introducedSub(seed)}>
      <ul className={primitives.list}>
        {items.map((a, i) => (
          <li
            key={a.artist}
            className={`${primitives.row} ${i === 0 ? primitives.rowFirst : ''} ${primitives.stagger}`}
            style={staggerStyle(i)}
          >
            <ArtThumb imageUrl={a.imageUrl} round />
            <span className={primitives.text}>
              <span className={primitives.name} title={a.artist}>
                {a.artist}
              </span>
              <span className={primitives.meta}>
                {a.othersQueues === 1 ? '1 queue' : `${a.othersQueues} queues`} from everyone else since
              </span>
            </span>
          </li>
        ))}
      </ul>
    </CardShell>
  );
}

/** Face-down until tapped (or a couple of seconds on screen), then it flips and throws confetti. Starts revealed under reduced motion. */
export function LabelCard({ label, variety, seed, active, reducedMotion }: SeedProps & { label: PersonLabelId; variety: number }) {
  const [tapped, setTapped] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const revealed = reducedMotion || tapped || timedOut;

  useEffect(() => {
    if (!active || reducedMotion) return;
    const t = window.setTimeout(() => setTimedOut(true), 2600);
    return () => window.clearTimeout(t);
  }, [active, reducedMotion]);

  const info = labelInfo(label);
  const pct = Math.round(variety * 100);
  return (
    <CardShell centered kicker="Your queuer type" heading={revealed ? info.title : labelTeaser(label, seed)}>
      <div className={styles.stage} aria-live="polite">
        {revealed ? (
          <div className={`${styles.faceUp} ${primitives.flip}`}>
            <Burst fire={active && !reducedMotion} seed={`${seed}:${label}`} count={36} />
            <span className={styles.labelEmoji} aria-hidden="true">
              {info.emoji}
            </span>
            <p className={styles.labelBlurb}>{labelBlurb(label, seed)}</p>
            <p className={primitives.note}>
              {pct}% of your queues were a different artist.
            </p>
          </div>
        ) : (
          <button type="button" className={styles.faceDown} onClick={() => setTapped(true)}>
            <span className={styles.faceDownMark} aria-hidden="true">
              ?
            </span>
            <span className={styles.faceDownHint}>Tap to reveal</span>
          </button>
        )}
      </div>
    </CardShell>
  );
}

export function MonthsCard({ months, seed }: SeedProps & { months: MonthTop[] }) {
  return (
    <CardShell kicker="Month by month" heading="Your year in artists" sub={monthsSub(seed)}>
      <ol className={styles.monthGrid}>
        {months.map((m, i) => (
          <li key={m.month} className={`${styles.monthCell} ${primitives.stagger}`} style={staggerStyle(i)}>
            <span className={styles.monthName}>{monthName(m.month)}</span>
            <span className={styles.monthArtist} title={m.topArtist ?? undefined}>
              {m.topArtist}
            </span>
          </li>
        ))}
      </ol>
    </CardShell>
  );
}

export function TwinCard({ twin, seed }: SeedProps & { twin: NonNullable<PersonWrapped['twin']> }) {
  return (
    <CardShell kicker="Your queue twin" heading="Spotted: your double" sub={twinSub(seed, twin.userId, twin.sharedArtists.length)}>
      <div className={`${styles.twin} ${primitives.pop}`}>
        <UserAvatar name={twin.userId} className={styles.twinAvatar} />
        <span className={styles.twinName}>{twin.userId}</span>
      </div>
      <p className={primitives.note}>You both queue:</p>
      <ul className={styles.chipRow}>
        {twin.sharedArtists.map((a, i) => (
          <li key={a} className={`${styles.artistChip} ${primitives.stagger}`} style={staggerStyle(i)} title={a}>
            {a}
          </li>
        ))}
      </ul>
    </CardShell>
  );
}

export function QueuedleCard({ q, seed, active, reducedMotion }: SeedProps & { q: NonNullable<PersonWrapped['queuedle']> }) {
  return (
    <CardShell centered kicker="Your Queuedle year" heading="Guess who played it" sub={queuedleSub(seed, q.rank)}>
      <div className={primitives.statGrid}>
        <div className={`${primitives.stat} ${primitives.stagger}`} style={staggerStyle(0)}>
          <CountUp className={primitives.statValue} value={q.games} active={active} reducedMotion={reducedMotion} />
          <span className={primitives.statLabel}>games played</span>
        </div>
        <div className={`${primitives.stat} ${primitives.stagger}`} style={staggerStyle(1)}>
          <span className={primitives.statValue}>{Math.round(q.avg)}</span>
          <span className={primitives.statLabel}>average score</span>
        </div>
        <div className={`${primitives.stat} ${primitives.stagger}`} style={staggerStyle(2)}>
          <span className={primitives.statValue}>{q.best}</span>
          <span className={primitives.statLabel}>best, on {bestDateLabel(q.bestDate)}</span>
        </div>
        {q.rank != null && (
          <div className={`${primitives.stat} ${primitives.stagger}`} style={staggerStyle(3)}>
            <span className={primitives.statValue}>{ordinal(q.rank)}</span>
            <span className={primitives.statLabel}>on the Queuedle table</span>
          </div>
        )}
      </div>
    </CardShell>
  );
}
