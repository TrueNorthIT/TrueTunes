import { PersonAvatar } from '../primitives/PersonAvatar';
import type { CardProps } from '../cardTypes';
import { ArtThumb } from '../primitives/ArtThumb';
import { Burst } from '../primitives/Burst';
import { CardShell } from '../primitives/CardShell';
import { CountUp } from '../primitives/CountUp';
import { monthName, ordinal, percentLabel } from '../primitives/format';
import primitives from '../primitives/primitives.module.css';
import { staggerStyle } from '../primitives/stagger';
import {
  BoardRow,
  DepartureBoard,
  IdBadge,
  Laminated,
  Lanyard,
  LedCounter,
  MemoEnvelope,
  Noticeboard,
  Plate,
  PostIt,
  wallTilt,
  Stamp,
} from '../retro';
import { bestDateLabel, rankLabel } from './personalFormat';
import {
  BADGE_ROLE,
  badgeSub,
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
    <span className={styles.queueCount}>
      {n}
      <span aria-hidden="true">×</span>
      <span className={primitives.srOnly}> queues</span>
    </span>
  );
}

/** "Priya Shah" as "PS". */
const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => [...w][0])
    .join('')
    .toUpperCase();

/** The "Your 2026" card: a lanyard ID badge swings in with the viewer's name on it. */
export function PersonTitleCard({
  name,
  year,
  seed,
  active,
  reducedMotion,
  kicker,
  heading,
  sub,
}: SeedProps & { name: string; year: number; kicker: string; heading: string; sub: string }) {
  return (
    <CardShell centered kicker={kicker} heading={heading} sub={sub}>
      <Lanyard active={active} reducedMotion={reducedMotion}>
        <IdBadge
          band="After hours"
          initials={initialsOf(name)}
          photo={<PersonAvatar name={name} className={styles.badgeAvatar} />}
        >
          <p className={styles.badgeName}>{name}</p>
          <p className={styles.badgeRole}>{BADGE_ROLE}</p>
          <p className={styles.badgeYear}>
            Level {year} <span aria-hidden="true">·</span> {badgeSub(seed)}
          </p>
        </IdBadge>
      </Lanyard>
    </CardShell>
  );
}

export function NotEnoughCard({ seed, minQueues }: { seed: string; minQueues: number | null }) {
  const { heading, sub } = notEnoughCopy(seed, minQueues);
  return (
    <CardShell centered kicker="Your year" heading={heading} sub={sub}>
      <div className={`${styles.notice} ${primitives.pop}`}>
        <p className={styles.noticeHead}>Notice of probation period</p>
        <p className={styles.noticeText}>
          Employee has not yet queued enough songs to be confirmed in post. Review: pending, pending, still pending.
        </p>
        <Stamp tone="red" className={styles.noticeStamp}>
          Probation period
        </Stamp>
      </div>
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
  return (
    <CardShell centered kicker="Your numbers" heading="You queued" sub={totalsSub(seed, me.rank, me.of)}>
      <div className={styles.stage}>
        <Burst fire={active && me.rank === 1 && me.of > 1} seed={seed} />
        <div className={styles.review}>
          <p className={styles.reviewHead}>Annual performance review</p>
          <LedCounter label="Songs queued" value={me.queues} active={active} reducedMotion={reducedMotion} />
          <p className={styles.reviewNote}>
            songs{period ? (/^(since|up to)/.test(period) ? `, counted ${period}` : `. Covers ${period}.`) : ''}
          </p>
          <div className={`${styles.reviewRow} ${primitives.stagger}`} style={staggerStyle(0)}>
            <span className={styles.reviewValue}>{percentLabel(me.share)}</span>
            <span className={styles.reviewLabel}>of everything the office queued</span>
          </div>
          <div className={`${styles.league} ${primitives.stagger}`} style={staggerStyle(1)}>
            <p className={styles.leagueHead}>League table</p>
            {me.rank > 1 && (
              <p className={styles.leagueGap} aria-hidden="true">
                …
              </p>
            )}
            <p className={styles.leagueYou}>
              <span className={styles.reviewValue}>{rankLabel(me.rank, me.of)}</span>
              <span className={styles.reviewLabel}>on the leaderboard</span>
            </p>
            {me.rank < me.of && (
              <p className={styles.leagueGap} aria-hidden="true">
                …
              </p>
            )}
          </div>
        </div>
      </div>
    </CardShell>
  );
}

export function TopTracksCard({ me, seed, active, reducedMotion }: SeedProps & { me: PersonWrapped }) {
  const first = me.topTracks[0];
  return (
    <CardShell kicker="Your top tracks" heading="On repeat" sub={topTracksSub(seed, first.count, first.trackName)}>
      <DepartureBoard title="Desk drawer mixtape" now="Now boarding">
        {me.topTracks.map((t, i) => (
          <BoardRow
            key={`${t.trackName}:${t.artist}`}
            rank={i + 1}
            art={<ArtThumb imageUrl={t.imageUrl} />}
            text={t.trackName}
            meta={
              <span className={styles.boardArtist} title={t.artist}>
                {t.artist}
              </span>
            }
            gate={<QueueCount n={t.count} />}
            active={active}
            reducedMotion={reducedMotion}
          />
        ))}
      </DepartureBoard>
    </CardShell>
  );
}

const NOTE_TONES = ['yellow', 'pink', 'green'] as const;

export function TopArtistsCard({ me, seed, active, reducedMotion }: SeedProps & { me: PersonWrapped }) {
  const first = me.topArtists[0];
  return (
    <CardShell kicker="Your top artists" heading="Your people" sub={topArtistsSub(seed, first.count, first.artist)}>
      <Noticeboard>
        {me.topArtists.map((a, i) => (
          <PostIt
            key={a.artist}
            tone={NOTE_TONES[i % 3]}
            tilt={wallTilt(i)}
            animate={active && !reducedMotion}
            index={i}
          >
            <span className={styles.noteBody}>
              <span className={styles.noteRank}>{i + 1}.</span>
              <ArtThumb imageUrl={a.imageUrl} round />
              <span className={styles.noteName} title={a.artist}>
                {a.artist}
              </span>
              <QueueCount n={a.count} />
            </span>
          </PostIt>
        ))}
      </Noticeboard>
    </CardShell>
  );
}

export function RequeuedCard({ track, seed, active, reducedMotion }: SeedProps & { track: RankedTrack }) {
  return (
    <CardShell centered kicker="Most re-queued" heading="You could not let go" sub={requeuedSub(seed, track.count)}>
      <div className={`${styles.stage} ${styles.hero}`}>
        <Burst fire={active} seed={seed} count={18} />
        <Plate sticker="Do not wash">
          <div className={`${styles.mug} ${primitives.pop}`}>
            <ArtThumb imageUrl={track.imageUrl} big />
          </div>
          <span className={styles.heroTitle}>{track.trackName}</span>
          <span className={styles.heroMeta}>{track.artist}</span>
        </Plate>
        <p className={styles.heroCount}>
          <CountUp value={track.count} active={active} reducedMotion={reducedMotion} />
          <span aria-hidden="true">×</span>
          <span className={primitives.srOnly}> times</span>
        </p>
        <p className={styles.mugNote}>Unwashed since the first queue.</p>
      </div>
    </CardShell>
  );
}

export function IntroducedCard({ items, seed }: SeedProps & { items: Introduction[] }) {
  return (
    <CardShell kicker="Artists you introduced" heading="You got there first" sub={introducedSub(seed)}>
      <ul className={styles.slips}>
        {items.map((a, i) => (
          <li key={a.artist} className={`${styles.slip} ${primitives.stagger}`} style={staggerStyle(i)}>
            <span className={styles.slipHead}>Referral bonus</span>
            <span className={styles.slipRow}>
              <ArtThumb imageUrl={a.imageUrl} round />
              <span className={styles.slipBody}>
                <span className={styles.slipName} title={a.artist}>
                  {a.artist}
                </span>
                <span className={styles.slipMeta}>
                  {a.othersQueues === 1 ? '1 queue' : `${a.othersQueues} queues`} from everyone else since
                </span>
              </span>
            </span>
          </li>
        ))}
      </ul>
    </CardShell>
  );
}

/** A sealed internal memo: tap it (or wait a couple of seconds) and it opens with an HR APPROVED stamp. Starts open under reduced motion. */
export function LabelCard({
  label,
  variety,
  seed,
  active,
  reducedMotion,
}: SeedProps & { label: PersonLabelId; variety: number }) {
  const info = labelInfo(label);
  const pct = Math.round(variety * 100);
  return (
    <CardShell centered kicker="Your queuer type" heading={labelTeaser(label, seed)}>
      <div className={styles.stage} aria-live="polite">
        <MemoEnvelope
          prompt="Tap to reveal"
          addressee="To: you. Private and confidential"
          header="Internal memo"
          meta="Re: your queuer type"
          stamp="HR approved"
          active={active}
          autoOpenMs={2600}
          reducedMotion={reducedMotion}
        >
          <span className={styles.labelEmoji} aria-hidden="true">
            {info.emoji}
          </span>
          <p className={styles.labelTitle}>{info.title}</p>
          <p className={styles.labelBlurb}>{labelBlurb(label, seed)}</p>
          <p className={styles.labelNote}>{pct}% of your queues were a different artist.</p>
        </MemoEnvelope>
      </div>
    </CardShell>
  );
}

export function MonthsCard({ months, seed }: SeedProps & { months: MonthTop[] }) {
  return (
    <CardShell kicker="Month by month" heading="Your year in artists" sub={monthsSub(seed)}>
      <div className={styles.timesheet}>
        <p className={styles.timesheetHead}>Timesheet: top artist by month</p>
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
        <p className={styles.timesheetSign}>Approved by: nobody checked</p>
      </div>
    </CardShell>
  );
}

export function TwinCard({ twin, seed }: SeedProps & { twin: NonNullable<PersonWrapped['twin']> }) {
  return (
    <CardShell
      kicker="Your queue twin"
      heading="Your work spouse"
      sub={twinSub(seed, twin.userId, twin.sharedArtists.length)}
    >
      <div className={primitives.pop}>
        <Plate sticker="Hello, my name is">
          <div className={styles.twin}>
            <PersonAvatar name={twin.userId} className={styles.twinAvatar} />
            <span className={styles.twinName}>{twin.userId}</span>
          </div>
        </Plate>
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

export function QueuedleCard({
  q,
  seed,
  active,
  reducedMotion,
}: SeedProps & { q: NonNullable<PersonWrapped['queuedle']> }) {
  return (
    <CardShell centered kicker="Your Queuedle year" heading="Guess who played it" sub={queuedleSub(seed, q.rank)}>
      <Laminated active={active} reducedMotion={reducedMotion}>
        <div className={styles.certificate}>
          <p className={styles.certHead}>Sports day certificate</p>
          <p className={styles.certText}>For services to guessing who queued it</p>
          <div className={styles.certGrid}>
            <div className={`${styles.certStat} ${primitives.stagger}`} style={staggerStyle(0)}>
              <CountUp className={styles.certValue} value={q.games} active={active} reducedMotion={reducedMotion} />
              <span className={styles.certLabel}>games played</span>
            </div>
            <div className={`${styles.certStat} ${primitives.stagger}`} style={staggerStyle(1)}>
              <span className={styles.certValue}>{Math.round(q.avg)}</span>
              <span className={styles.certLabel}>average score</span>
            </div>
            <div className={`${styles.certStat} ${primitives.stagger}`} style={staggerStyle(2)}>
              <span className={styles.certValue}>{q.best}</span>
              <span className={styles.certLabel}>best, on {bestDateLabel(q.bestDate)}</span>
            </div>
            {q.rank != null && (
              <div className={`${styles.certStat} ${primitives.stagger}`} style={staggerStyle(3)}>
                <span className={styles.certValue}>{ordinal(q.rank)}</span>
                <span className={styles.certLabel}>on the Queuedle table</span>
              </div>
            )}
          </div>
        </div>
      </Laminated>
    </CardShell>
  );
}
