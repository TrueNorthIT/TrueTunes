import { pick } from '../primitives/copyUtils';
import { CardShell } from '../primitives/CardShell';
import { ArtistRaceChart } from './ArtistRaceChart';
import { MonthChart } from './MonthChart';
import { ME_PEAK_NOTES, ME_QUEUES_LINES, PEAK_NOTES, QUEUES_LINES, RACE_LINES } from './chartCopy';
import type { MonthPoint, Race } from './chartMath';

interface Motion {
  active: boolean;
  reducedMotion: boolean;
}

/** Office: the office's queues month by month on a flip chart. */
export function OfficeQueuesByMonthCard({ months, seed, ...motion }: { months: MonthPoint[]; seed: string } & Motion) {
  return (
    <CardShell kicker="Month by month" heading="Queues per month" sub={pick(QUEUES_LINES, seed)}>
      <MonthChart office={months} note={pick(PEAK_NOTES, `${seed}note`)} {...motion} />
    </CardShell>
  );
}

/** Personal: your months as a share of your year over the office's, on one axis. */
export function MyQueuesByMonthCard({
  office,
  mine,
  seed,
  ...motion
}: { office: MonthPoint[]; mine: MonthPoint[]; seed: string } & Motion) {
  return (
    <CardShell kicker="Month by month" heading="Your output vs the office" sub={pick(ME_QUEUES_LINES, seed)}>
      <MonthChart office={office} mine={mine} note={pick(ME_PEAK_NOTES, `${seed}note`)} {...motion} />
    </CardShell>
  );
}

/** Office: the top five artists' monthly ranks as a bump chart. */
export function ArtistRaceCard({ race, seed, ...motion }: { race: Race; seed: string } & Motion) {
  return (
    <CardShell kicker="The artist race" heading="Who overtook whom" sub={pick(RACE_LINES, seed)}>
      <ArtistRaceChart race={race} {...motion} />
    </CardShell>
  );
}
