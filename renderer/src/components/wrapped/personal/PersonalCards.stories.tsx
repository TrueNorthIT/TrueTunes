import type { Meta, StoryObj } from '@storybook/react-vite';
import { wrapped } from '../../../test/fixtures/azure';
import type { WrappedContext } from '../cardTypes';
import { useReducedMotion } from '../primitives/useReducedMotion';
import { StoryFrame } from '../storyFrame';
import { SummaryCard } from '../SummaryCard';
import { summaryModel } from '../WrappedPanel';
import { buildPersonalCards } from './buildPersonalCards';
import { PersonTitleCard } from './PersonalCards';

const data = wrapped();
const base = data.people[0];
const ctx: WrappedContext = {
  year: 2026,
  dataFrom: data.dataFrom,
  dataTo: Date.parse('2026-12-01T00:00:00Z'),
  minQueues: data.minQueues,
  seed: base.userId,
};
const longName =
  'An Extremely Long Track Title That Keeps Going Well Past The Edge Of Any Sensible Row (Deluxe Remastered)';
const longArtist = 'The Unnecessarily Long-Named Philharmonic Orchestra Featuring Several Very Patient Guests';

/** Shows one card from the personal builder, the way the player does (reduced motion follows the browser). */
function CardStory({ me, id, active = true }: { me: PersonWrapped | null; id: string; active?: boolean }) {
  const reducedMotion = useReducedMotion();
  const spec = buildPersonalCards(me, data.office, ctx).find((c) => c.id === id);
  if (!spec) return <p>Card skipped: no data.</p>;
  return (
    <StoryFrame section="me">
      <div style={{ padding: '1.5em', position: 'relative' }}>{spec.render({ active, reducedMotion })}</div>
    </StoryFrame>
  );
}

const meta = {
  title: 'Wrapped/Personal cards',
  component: CardStory,
  args: { me: base, id: 'me-totals' },
  // The mock backend serves the invented office's profile pictures, so every person shows their photo (or initial).
  parameters: { backend: 'mock' },
} satisfies Meta<typeof CardStory>;
export default meta;
type Story = StoryObj<typeof meta>;

export const TotalsPopulated: Story = { args: { me: { ...base, rank: 3, of: 41, share: 0.043 } } };
export const TotalsRankOne: Story = { args: { me: { ...base, rank: 1, share: 0.31 } } };
export const TotalsLast: Story = {
  args: { me: { ...base, queues: 11, trackQueues: 10, rank: 12, of: 12, share: 0.002 } },
};
export const TotalsShareNearZero: Story = {
  args: { me: { ...base, queues: 10, share: 0.0004, rank: 40, of: 41 } },
};

export const TopTracks: Story = { args: { id: 'me-top-tracks' } };
export const TopTracksLongNamesNoArt: Story = {
  args: {
    id: 'me-top-tracks',
    me: {
      ...base,
      topTracks: base.topTracks.map((t, i) => ({
        ...t,
        trackName: i % 2 ? longName : t.trackName,
        artist: i % 2 ? longArtist : t.artist,
        imageUrl: i < 3 ? null : t.imageUrl,
      })),
    },
  },
};
export const TopTracksFewer: Story = {
  args: { id: 'me-top-tracks', me: { ...base, topTracks: base.topTracks.slice(0, 2) } },
};

export const TopArtists: Story = { args: { id: 'me-top-artists' } };
export const TopArtistsLongNoArt: Story = {
  args: {
    id: 'me-top-artists',
    me: {
      ...base,
      topArtists: base.topArtists.map((a, i) => ({ ...a, artist: i === 0 ? longArtist : a.artist, imageUrl: null })),
    },
  },
};

export const Requeued: Story = { args: { id: 'me-requeued' } };
export const RequeuedLongNoArt: Story = {
  args: {
    id: 'me-requeued',
    me: {
      ...base,
      mostRequeued: { ...base.topTracks[0], trackName: longName, artist: longArtist, imageUrl: null, count: 2 },
    },
  },
};
export const RequeuedSkippedWhenNull: Story = { args: { id: 'me-requeued', me: { ...base, mostRequeued: null } } };

export const Introduced: Story = { args: { id: 'me-introduced' } };
export const IntroducedSingleNoArt: Story = {
  args: {
    id: 'me-introduced',
    me: { ...base, introductions: [{ ...base.introductions[0], artist: longArtist, imageUrl: null, othersQueues: 1 }] },
  },
};

export const LabelLoyalist: Story = { args: { id: 'me-label', me: { ...base, label: 'loyalist', variety: 0.18 } } };
export const LabelExplorer: Story = { args: { id: 'me-label', me: { ...base, label: 'explorer', variety: 0.74 } } };
export const LabelAllRounder: Story = {
  args: { id: 'me-label', me: { ...base, label: 'all-rounder', variety: 0.45 } },
};

export const Months: Story = { args: { id: 'me-months' } };
export const MonthsLongNames: Story = {
  args: {
    id: 'me-months',
    me: { ...base, months: base.months.map((m, i) => ({ ...m, topArtist: i % 2 ? longArtist : m.topArtist })) },
  },
};
export const MonthsSingle: Story = { args: { id: 'me-months', me: { ...base, months: base.months.slice(0, 1) } } };

export const Twin: Story = {
  args: {
    id: 'me-twin',
    me: {
      ...base,
      twin: { userId: 'Tamsin Okoro-Vale', sharedArtists: base.topArtists.slice(0, 4).map((a) => a.artist) },
    },
  },
};
export const TwinLongNames: Story = {
  args: {
    id: 'me-twin',
    me: {
      ...base,
      twin: { userId: 'Fergus Westlake-Montgomery the Third of Leeds', sharedArtists: [longArtist, 'Pixies', 'Oasis'] },
    },
  },
};
export const NoTwin: Story = { args: { id: 'me-twin', me: { ...base, twin: null } } };

export const Queuedle: Story = {
  args: {
    id: 'me-queuedle',
    me: { ...base, queuedle: { games: 31, avg: 74.4, best: 96, bestDate: '2026-03-12', rank: 4 } },
  },
};
export const QueuedleRankOne: Story = {
  args: {
    id: 'me-queuedle',
    me: { ...base, queuedle: { games: 5, avg: 91, best: 100, bestDate: '2026-11-02', rank: 1 } },
  },
};
export const QueuedleUnranked: Story = {
  args: {
    id: 'me-queuedle',
    me: { ...base, queuedle: { games: 1, avg: 40, best: 40, bestDate: '2026-06-01', rank: null } },
  },
};
export const QueuedleNotPlayed: Story = { args: { id: 'me-queuedle', me: { ...base, queuedle: null } } };

export const NotEnoughQueues: Story = { args: { id: 'me-not-enough', me: null } };

/** The "Your 2026" lanyard card. */
function TitleStory({ name }: { name: string }) {
  const reducedMotion = useReducedMotion();
  return (
    <StoryFrame section="me">
      <PersonTitleCard
        name={name}
        year={2026}
        seed="story"
        active
        reducedMotion={reducedMotion}
        kicker="Now it gets personal"
        heading="Your 2026"
        sub="Right. Let us talk about you."
      />
    </StoryFrame>
  );
}
export const Lanyard: StoryObj<typeof TitleStory> = {
  render: (a) => <TitleStory {...a} />,
  args: { name: 'Tamsin Okoro-Vale' },
};
export const LanyardLongName: StoryObj<typeof TitleStory> = {
  render: (a) => <TitleStory {...a} />,
  args: { name: 'Fergus Westlake-Montgomery the Third of Leeds' },
};

/** The summary receipt, with a stand-in for the download button. */
function SummaryStory({ me: person }: { me: PersonWrapped }) {
  const model = summaryModel(person, 2026, 'April to November 2026');
  return (
    <StoryFrame section="me">
      <SummaryCard model={model} download={<button type="button">Download your receipt</button>} />
    </StoryFrame>
  );
}
export const SummaryReceipt: StoryObj<typeof SummaryStory> = {
  render: (a) => <SummaryStory {...a} />,
  args: { me: { ...base, label: 'explorer', rank: 3, of: 41 } },
};

export const TotalsFiveDigits: Story = { args: { me: { ...base, queues: 2603, rank: 1, of: 120, share: 0.16 } } };
export const TotalsRealDataFirstOf120: Story = {
  args: { me: { ...base, queues: 16363, trackQueues: 16000, rank: 1, of: 120, share: 0.21 } },
};
export const TotalsSixDigits: Story = {
  args: { me: { ...base, queues: 123456, trackQueues: 120000, rank: 115, of: 120, share: 0.31 } },
};
