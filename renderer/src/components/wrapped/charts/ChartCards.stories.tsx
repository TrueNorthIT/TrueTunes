import type { Meta, StoryObj } from '@storybook/react-vite';
import { StoryFrame } from '../storyFrame';
import { buildOfficeCards } from '../office/buildOfficeCards';
import { buildPersonalCards } from '../personal/buildPersonalCards';
import { wrapped } from '../../../test/fixtures/azure';
import { ArtistRaceCard, MyQueuesByMonthCard, OfficeQueuesByMonthCard } from './ChartCards';
import type { MonthPoint, Race } from './chartMath';

// The two chart cards of Wrapped. Invented numbers and invented artists; nothing here reaches Sonos.
const motion = { active: true, reducedMotion: true };
const seed = 'story';

const MONTHS = [
  '2026-02',
  '2026-03',
  '2026-04',
  '2026-05',
  '2026-06',
  '2026-07',
  '2026-08',
  '2026-09',
  '2026-10',
  '2026-11',
];
const month = (counts: number[]): MonthPoint[] => counts.map((queues, i) => ({ month: MONTHS[i], queues }));
const office = month([212, 340, 298, 410, 365, 180, 150, 390, 520, 455]);
const mine = month([20, 41, 36, 18, 52, 9, 4, 33, 61, 47]);

const art = (artist: string, ranks: (number | null)[]) => ({
  artist,
  imageUrl: null,
  ranks,
  counts: ranks.map((r) => (r == null ? 0 : 60 - r * 4)),
});
const race: Race = {
  months: MONTHS,
  artists: [
    art('Moonbeam Disco', [1, 1, 2, 1, 1, 3, 4, 2, 1, 1]),
    art('The Photocopiers', [3, 2, 1, 2, 4, 1, 1, 1, 2, 3]),
    art('Kettle Boil', [2, 4, 3, 3, 2, 2, 2, 3, 3, 2]),
    art('Susan from Accounts', [5, 3, 5, 4, 3, 4, 3, 4, 4, 4]),
    art('Lanyard Orchestra', [4, 5, 4, 12, 5, 5, 5, 5, 5, 5]),
  ],
};

const meta = {
  title: 'Wrapped/Chart cards',
  decorators: [
    (Story, ctx) => (
      <StoryFrame section={ctx.parameters.section ?? 'office'}>
        <Story />
      </StoryFrame>
    ),
  ],
  parameters: { backend: 'mock' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const OfficeQueues: Story = {
  render: () => <OfficeQueuesByMonthCard months={office} seed={seed} {...motion} />,
};
export const OfficeQueuesMotion: Story = {
  render: () => <OfficeQueuesByMonthCard months={office} seed={seed} active reducedMotion={false} />,
};
export const OfficeQueuesPhone: Story = {
  render: () => (
    <div style={{ width: 340 }}>
      <OfficeQueuesByMonthCard months={office} seed={seed} {...motion} />
    </div>
  ),
};
export const MyQueues: Story = {
  parameters: { section: 'me' },
  render: () => <MyQueuesByMonthCard office={office} mine={mine} seed={seed} {...motion} />,
};
export const MyQueuesPhone: Story = {
  parameters: { section: 'me' },
  render: () => (
    <div style={{ width: 340 }}>
      <MyQueuesByMonthCard office={office} mine={mine} seed={seed} {...motion} />
    </div>
  ),
};
/** The person was away for months: their line breaks into zeros, never a gap, because the server counts them as 0. */
export const MyQueuesMissingMonths: Story = {
  parameters: { section: 'me' },
  render: () => (
    <MyQueuesByMonthCard office={office} mine={month([0, 0, 0, 18, 52, 0, 0, 33, 61, 47])} seed={seed} {...motion} />
  ),
};

export const ArtistRace: Story = {
  render: () => <ArtistRaceCard race={race} seed={seed} {...motion} />,
};
export const ArtistRaceMotion: Story = {
  render: () => <ArtistRaceCard race={race} seed={seed} active reducedMotion={false} />,
};
export const ArtistRacePhone: Story = {
  render: () => (
    <div style={{ width: 340 }}>
      <ArtistRaceCard race={race} seed={seed} {...motion} />
    </div>
  ),
};
/** One artist joined in May and one dropped out in September: lines break and end where the data does. */
export const ArtistRaceMissingMonths: Story = {
  render: () => (
    <ArtistRaceCard
      race={{
        ...race,
        artists: [
          race.artists[0],
          art('Late Starter', [null, null, null, 5, 3, 2, 3, 2, 2, 1]),
          art('Early Leaver', [4, 3, 1, 2, null, null, null, null, null, null]),
          art('Blip', [null, 5, null, null, 4, null, 4, 5, null, 4]),
          race.artists[3],
        ],
      }}
      seed={seed}
      {...motion}
    />
  ),
};
export const ArtistRaceLongNames: Story = {
  render: () => (
    <ArtistRaceCard
      race={{
        ...race,
        artists: race.artists.map((a, i) => ({
          ...a,
          artist: `${a.artist} and the Extremely Long-Named Experimental Ensemble Number ${i + 1}`,
        })),
      }}
      seed={seed}
      {...motion}
    />
  ),
};
export const ArtistRaceLongNamesPhone: Story = {
  render: () => (
    <div style={{ width: 340 }}>
      <ArtistRaceCard
        race={{
          ...race,
          artists: race.artists.map((a, i) => ({
            ...a,
            artist: `${a.artist} and the Extremely Long-Named Ensemble ${i + 1}`,
          })),
        }}
        seed={seed}
        {...motion}
      />
    </div>
  ),
};

/** A single month of data is not a chart: the builders leave both cards out, so nothing renders here. */
export const OneMonthIsSkipped: Story = {
  render: () => {
    const base = wrapped();
    const one = month([300]);
    const o = {
      ...base.office,
      queuesByMonth: one,
      artistRace: { months: [MONTHS[0]], artists: [art('Solo', [1])] },
    } as OfficeWrapped;
    const me = { ...base.people[0], queuesByMonth: one } as unknown as PersonWrapped;
    const ctx = { year: 2026, dataFrom: null, minQueues: null, seed };
    const ids = [...buildOfficeCards(o, ctx), ...buildPersonalCards(me, o, ctx)]
      .map((c) => c.id)
      .filter((id) => /queues-by-month|artist-race/.test(id));
    return (
      <p>{ids.length === 0 ? 'No chart cards built for a single month.' : `Unexpected cards: ${ids.join(', ')}`}</p>
    );
  },
};
