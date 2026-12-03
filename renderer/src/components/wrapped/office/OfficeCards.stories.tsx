import type { Meta, StoryObj } from '@storybook/react-vite';
import { wrapped } from '../../../test/fixtures/azure';
import { StoryFrame } from '../storyFrame';
import {
  AwardCard,
  BusiestCard,
  FirstSongCard,
  IntroducedCard,
  MonthsCard,
  OfficeLabelCard,
  QueuedleCard,
  QuizCard,
  TopAlbumsCard,
  TopArtistsCard,
  TopTracksCard,
  TotalsCard,
} from './OfficeCards';

// The office cards of Wrapped, on the section gradient. Data is the mock backend's invented office.
const office = wrapped().office;
const motion = { active: true, reducedMotion: true };
const seed = 'story';

const meta = {
  title: 'Wrapped/Office cards',
  decorators: [(Story) => <StoryFrame><Story /></StoryFrame>],
  parameters: { backend: 'mock' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Totals: Story = { render: () => <TotalsCard office={office} since="February to November 2026" seed={seed} {...motion} /> };
export const TotalsNoHours: Story = {
  render: () => <TotalsCard office={{ ...office, airtimeMs: null }} since={null} seed={seed} {...motion} />,
};
export const FirstSong: Story = {
  render: () => <FirstSongCard first={office.firstSong!} seed={seed} />,
};
export const FirstSongNoArt: Story = {
  render: () => <FirstSongCard first={{ ...office.firstSong!, imageUrl: null }} seed={seed} />,
};
export const TopTracks: Story = { render: () => <TopTracksCard tracks={office.topTracks} seed={seed} /> };
export const TopTracksLongNames: Story = {
  render: () => (
    <TopTracksCard
      seed={seed}
      tracks={office.topTracks.map((t, i) => ({
        ...t,
        trackName: `${t.trackName} (Extended Anniversary Remaster With A Very Long Subtitle)`,
        imageUrl: i === 1 ? null : t.imageUrl,
      }))}
    />
  ),
};
export const TopArtists: Story = { render: () => <TopArtistsCard artists={office.topArtists} seed={seed} /> };
export const TopAlbums: Story = { render: () => <TopAlbumsCard albums={office.topAlbums} seed={seed} /> };
export const Busiest: Story = { render: () => <BusiestCard busiest={office.busiest!} seed={seed} {...motion} /> };
export const Months: Story = { render: () => <MonthsCard months={office.months} seed={seed} /> };
export const Introduced: Story = { render: () => <IntroducedCard intros={office.introductions} seed={seed} /> };
export const Label: Story = { render: () => <OfficeLabelCard label="friday-feeling" seed={seed} reducedMotion /> };
export const LabelUnrevealed: Story = {
  render: () => <OfficeLabelCard label="genre-tourists" seed={seed} reducedMotion={false} />,
};
export const AwardEarworm: Story = {
  render: () => <AwardCard id="earworm" award={office.awards.earworm!} seed={seed} active />,
};
export const AwardNightOwl: Story = {
  render: () => <AwardCard id="nightOwl" award={{ userId: 'Tamsin Okoro-Vale', value: 23 }} seed={seed} active />,
};
export const AwardLongest: Story = {
  render: () => (
    <AwardCard
      id="longestTrack"
      award={{ userId: 'Bram Heslop', value: 662_000, track: office.topTracks[0] }}
      seed={seed}
      active
    />
  ),
};
export const AwardExplicit: Story = {
  render: () => <AwardCard id="mostExplicit" award={{ userId: 'Idris Quennell', value: 62 }} seed={seed} active />,
};
export const Quiz: Story = { render: () => <QuizCard id="story-quiz" question={office.quiz[0]} seed={seed} active /> };
export const Queuedle: Story = {
  render: () => (
    <QueuedleCard
      q={{ games: 412, players: 17, champion: { userName: 'Marisol Tennant', avg: 78.4, games: 41 } }}
      seed={seed}
      {...motion}
    />
  ),
};
export const QueuedleNoChampion: Story = {
  render: () => <QueuedleCard q={{ games: 12, players: 3, champion: null }} seed={seed} {...motion} />,
};
