import { useEffect, useState, type CSSProperties } from 'react';
import { PersonAvatar } from '../primitives/PersonAvatar';
import type { CardProps } from '../cardTypes';
import { ArtThumb } from '../primitives/ArtThumb';
import { CardShell } from '../primitives/CardShell';
import { monthName, ordinal, percentLabel } from '../primitives/format';
import { Field, FieldGrid, FileStamp, IndexCard, IndexTray, RecordCard } from '../file';
import { bestDateLabel } from './personalFormat';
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

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);
/** Small deterministic tilts for the stacked index cards. */
const tiltOf = (i: number) => [-0.8, 0.6, -0.4, 0.9, -0.6][i % 5];

export function NotEnoughCard({ seed, minQueues }: { seed: string; minQueues: number | null }) {
  const { heading, sub } = notEnoughCopy(seed, minQueues);
  return (
    <CardShell centered kicker="Your year" heading={heading} sub={sub}>
      <RecordCard code="File pending" decor={['copy']} title="Probationary period">
        <FieldGrid columns={1}>
          <Field
            label="Queues needed to be confirmed in post"
            value={minQueues != null ? minQueues : 'A few more'}
            size="xl"
          />
          <Field label="Review" value="Pending, pending, still pending." size="md" index={1} />
        </FieldGrid>
      </RecordCard>
    </CardShell>
  );
}

export function TotalsCard({
  me,
  period,
  seed,
  active,
  reducedMotion,
}: SeedProps & { me: PersonWrapped; period: string | null }) {
  const periodText = period ? (/^(since|up to)/.test(period) ? `Counted ${period}.` : `Covers ${period}.`) : null;
  return (
    <CardShell centered kicker="Your numbers" heading="You queued" sub={totalsSub(seed, me.rank, me.of)}>
      <RecordCard code="Annual record" decor={['clip', 'copy']} animate={active && !reducedMotion}>
        <FieldGrid columns={3}>
          <Field label="Songs queued" value={me.queues} size="xl" />
          <Field label="Share of the office" value={percentLabel(me.share)} size="xl" index={1} />
          <Field
            label="League position"
            value={
              <>
                {ordinal(me.rank)}
                <span className={styles.of}> of {me.of}</span>
              </>
            }
            size="xl"
            index={2}
          />
        </FieldGrid>
        {periodText && <p className={styles.note}>{periodText}</p>}
      </RecordCard>
    </CardShell>
  );
}

export function TopTracksCard({ me, seed, active, reducedMotion }: SeedProps & { me: PersonWrapped }) {
  const first = me.topTracks[0];
  return (
    <CardShell
      centered
      kicker="Your top tracks"
      heading="On repeat"
      sub={topTracksSub(seed, first.count, first.trackName)}
    >
      <IndexTray label="Your most requested tracks">
        {me.topTracks.map((t, i) => (
          <IndexCard
            key={`${t.trackName}:${t.artist}`}
            rank={i + 1}
            art={<ArtThumb imageUrl={t.imageUrl} />}
            title={t.trackName}
            sub={t.artist}
            figure={t.count}
            figureLabel={plural(t.count, 'time requested', 'times requested')}
            tilt={tiltOf(i)}
            index={i}
            animate={active && !reducedMotion}
          />
        ))}
      </IndexTray>
    </CardShell>
  );
}

export function TopArtistsCard({ me, seed, active, reducedMotion }: SeedProps & { me: PersonWrapped }) {
  const first = me.topArtists[0];
  const animate = active && !reducedMotion;
  return (
    <CardShell
      centered
      kicker="Your top artists"
      heading="Your people"
      sub={topArtistsSub(seed, first.count, first.artist)}
    >
      <ol className={styles.directory} aria-label="Your most queued artists">
        {me.topArtists.map((a, i) => (
          <li
            key={a.artist}
            className={`${styles.dirCard} ${animate ? styles.deal : ''}`}
            style={{ '--i': i } as CSSProperties}
          >
            <span className={styles.dirRank}>{i + 1}</span>
            <ArtThumb imageUrl={a.imageUrl} round />
            <span className={styles.dirName} title={a.artist}>
              {a.artist}
            </span>
            <span className={styles.dirFigure}>{a.count}</span>
            <span className={styles.dirLabel}>{plural(a.count, 'queue', 'queues')}</span>
          </li>
        ))}
      </ol>
    </CardShell>
  );
}

export function RequeuedCard({ track, seed, active, reducedMotion }: SeedProps & { track: RankedTrack }) {
  return (
    <CardShell centered kicker="Most re-queued" heading="You could not let go" sub={requeuedSub(seed, track.count)}>
      <RecordCard code="Repeated request" decor={['ring', 'staple']} animate={active && !reducedMotion}>
        <div className={styles.requeueRow}>
          <ArtThumb imageUrl={track.imageUrl} />
          <div className={styles.requeueText}>
            <p className={styles.requeueTitle} title={track.trackName}>
              {track.trackName}
            </p>
            <p className={styles.requeueArtist} title={track.artist}>
              {track.artist}
            </p>
          </div>
        </div>
        <FieldGrid columns={1}>
          <Field label="Times requested" value={track.count} size="xl" />
        </FieldGrid>
        <p className={styles.note}>Unwashed since the first queue.</p>
      </RecordCard>
    </CardShell>
  );
}

export function IntroducedCard({ items, seed, active, reducedMotion }: SeedProps & { items: Introduction[] }) {
  return (
    <CardShell centered kicker="Artists you introduced" heading="You got there first" sub={introducedSub(seed)}>
      <RecordCard code="Referrals" decor={['punch', 'reviewed']} animate={active && !reducedMotion}>
        <ul className={styles.ledger} aria-label="Artists you introduced to the office">
          {items.map((a) => (
            <li key={a.artist} className={styles.ledgerRow}>
              <ArtThumb imageUrl={a.imageUrl} round />
              <span className={styles.ledgerName} title={a.artist}>
                {a.artist}
              </span>
              <span className={styles.ledgerFigure}>
                <span className={styles.ledgerNumber}>{a.othersQueues}</span>
                <span className={styles.ledgerLabel}>
                  {plural(a.othersQueues, 'queue', 'queues')} from everyone else since
                </span>
              </span>
            </li>
          ))}
        </ul>
      </RecordCard>
    </CardShell>
  );
}

/**
 * The performance assessment: tap the page (or wait a couple of seconds) and the red stamp lands with your type.
 * It starts stamped under reduced motion.
 */
export function LabelCard({
  label,
  variety,
  seed,
  active,
  reducedMotion,
}: SeedProps & { label: PersonLabelId; variety: number }) {
  const info = labelInfo(label);
  const pct = Math.round(variety * 100);
  const [tapped, setTapped] = useState(false);
  const stamped = tapped || reducedMotion;
  useEffect(() => {
    if (!active || stamped) return;
    const t = setTimeout(() => setTapped(true), 2500);
    return () => clearTimeout(t);
  }, [active, stamped]);
  return (
    <CardShell centered kicker="Your queuer type" heading={labelTeaser(label, seed)}>
      <RecordCard code="Performance assessment" decor={['confidential', 'staple']}>
        <div aria-live="polite" className={styles.verdict}>
          {stamped ? (
            <>
              <FileStamp animate={!reducedMotion} className={styles.stampNow}>
                {info.title}
              </FileStamp>
              <FieldGrid columns={1}>
                <Field label="Queues that were a different artist" value={`${pct}%`} size="xl" />
                <Field label="Assessor's comment" value={labelBlurb(label, seed)} size="md" index={1} />
              </FieldGrid>
            </>
          ) : (
            <button type="button" className={styles.stampHere} onClick={() => setTapped(true)}>
              Tap to reveal
              <span className={styles.stampHereSub}>Assessment awaiting stamp</span>
            </button>
          )}
        </div>
      </RecordCard>
    </CardShell>
  );
}

export function MonthsCard({ months, seed, active, reducedMotion }: SeedProps & { months: MonthTop[] }) {
  return (
    <CardShell centered kicker="Month by month" heading="Your year in artists" sub={monthsSub(seed)}>
      <RecordCard code="Timesheet: top artist by month" decor={['ring', 'clip']} animate={active && !reducedMotion}>
        <ol className={styles.monthGrid}>
          {months.map((m) => (
            <li key={m.month} className={styles.monthCell}>
              <span className={styles.monthName}>{monthName(m.month)}</span>
              <span className={styles.monthArtist} title={m.topArtist ?? undefined}>
                {m.topArtist}
              </span>
              <span className={styles.monthQueues}>
                {m.queues} {plural(m.queues, 'queue', 'queues')}
              </span>
            </li>
          ))}
        </ol>
      </RecordCard>
    </CardShell>
  );
}

export function TwinCard({
  twin,
  me,
  seed,
  active,
  reducedMotion,
}: SeedProps & { twin: NonNullable<PersonWrapped['twin']>; me: string }) {
  return (
    <CardShell
      centered
      kicker="Your closest match"
      heading="Your queue twin"
      sub={twinSub(seed, twin.userId, twin.sharedArtists.length)}
    >
      <RecordCard code="Colleague file" decor={['staple', 'reviewed']} animate={active && !reducedMotion}>
        <div className={styles.pair}>
          <div className={styles.person}>
            <PersonAvatar name={me} className={styles.avatar} />
            <span className={styles.personName}>{me}</span>
            <span className={styles.personRole}>You</span>
          </div>
          <div className={styles.person}>
            <PersonAvatar name={twin.userId} className={styles.avatar} />
            <span className={styles.personName}>{twin.userId}</span>
            <span className={styles.personRole}>Queue twin</span>
          </div>
        </div>
        <p className={styles.listLabel}>Artists you both queue</p>
        <ul className={styles.shared}>
          {twin.sharedArtists.map((a) => (
            <li key={a} title={a}>
              {a}
            </li>
          ))}
        </ul>
      </RecordCard>
    </CardShell>
  );
}

export function QueuedleCard({
  q,
  seed,
  active,
  reducedMotion,
}: SeedProps & { q: NonNullable<PersonWrapped['queuedle']> }) {
  return (
    <CardShell centered kicker="Your Queuedle year" heading="Guess who played it" sub={queuedleSub(seed, q.rank)}>
      <RecordCard
        code="Training record: guessing who queued it"
        decor={['punch', 'copy']}
        animate={active && !reducedMotion}
      >
        <FieldGrid columns={2}>
          <Field label="Games played" value={q.games} size="xl" />
          <Field label="Average score" value={Math.round(q.avg)} size="xl" index={1} />
          <Field label={`Best score, on ${bestDateLabel(q.bestDate)}`} value={q.best} size="xl" index={2} />
          {q.rank != null && <Field label="Queuedle table position" value={ordinal(q.rank)} size="xl" index={3} />}
        </FieldGrid>
      </RecordCard>
    </CardShell>
  );
}
