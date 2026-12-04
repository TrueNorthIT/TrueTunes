import type { Meta, StoryObj } from '@storybook/react-vite';
import { wrapped } from '../../../test/fixtures/azure';
import { StoryFrame } from '../storyFrame';
import {
  BusiestCard,
  FirstSongCard,
  IntroducedCard,
  MonthsCard,
  OfficeLabelCard,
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
  decorators: [
    (Story) => (
      <StoryFrame>
        <Story />
      </StoryFrame>
    ),
  ],
  parameters: { backend: 'mock' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Totals: Story = {
  render: () => <TotalsCard office={office} since="February to November 2026" seed={seed} {...motion} />,
};
export const TotalsNoHours: Story = {
  render: () => <TotalsCard office={{ ...office, airtimeMs: null }} since={null} seed={seed} {...motion} />,
};
export const FirstSong: Story = {
  render: () => <FirstSongCard first={office.firstSong!} seed={seed} {...motion} />,
};
export const FirstSongNoArtLongNames: Story = {
  render: () => (
    <FirstSongCard
      first={{
        ...office.firstSong!,
        imageUrl: null,
        trackName: `${office.firstSong!.trackName} (Extended Anniversary Remaster With A Very Long Subtitle)`,
      }}
      seed={seed}
      {...motion}
    />
  ),
};
export const TopTracks: Story = { render: () => <TopTracksCard tracks={office.topTracks} seed={seed} {...motion} /> };
export const TopTracksLongNames: Story = {
  render: () => (
    <TopTracksCard
      seed={seed}
      {...motion}
      tracks={office.topTracks.map((t, i) => ({
        ...t,
        trackName: `${t.trackName} (Extended Anniversary Remaster With A Very Long Subtitle)`,
        imageUrl: i === 1 ? null : t.imageUrl,
      }))}
    />
  ),
};
export const TopArtists: Story = {
  render: () => <TopArtistsCard artists={office.topArtists} seed={seed} {...motion} />,
};
export const TopArtistsLongNamesNoArt: Story = {
  render: () => (
    <TopArtistsCard
      seed={seed}
      {...motion}
      artists={office.topArtists.map((a, i) => ({
        ...a,
        artist: `${a.artist} and The Extremely Long-Named Backing Band`,
        imageUrl: i % 2 ? null : a.imageUrl,
      }))}
    />
  ),
};
export const TopAlbums: Story = { render: () => <TopAlbumsCard albums={office.topAlbums} seed={seed} /> };
export const TopAlbumsLongNamesNoArt: Story = {
  render: () => (
    <TopAlbumsCard
      seed={seed}
      albums={office.topAlbums.map((a, i) => ({
        ...a,
        album: `${a.album}: The Complete Sessions, Deluxe Anniversary Edition`,
        imageUrl: i === 1 ? null : a.imageUrl,
      }))}
    />
  ),
};
export const Busiest: Story = { render: () => <BusiestCard busiest={office.busiest!} seed={seed} {...motion} /> };
export const BusiestAnimated: Story = {
  render: () => <BusiestCard busiest={{ ...office.busiest!, weekday: 2 }} seed={seed} active reducedMotion={false} />,
};
export const Months: Story = { render: () => <MonthsCard months={office.months} seed={seed} /> };
export const MonthsLongNames: Story = {
  render: () => (
    <MonthsCard
      seed={seed}
      months={office.months.map((m, i) => ({
        ...m,
        topArtist: i % 3 === 0 ? null : `${m.topArtist ?? 'Someone'} and The Remarkably Long Named Orchestra`,
      }))}
    />
  ),
};
export const Introduced: Story = { render: () => <IntroducedCard intros={office.introductions} seed={seed} /> };
export const IntroducedLongNamesNoArt: Story = {
  render: () => (
    <IntroducedCard
      seed={seed}
      intros={office.introductions.map((x, i) => ({
        ...x,
        artist: `${x.artist} and The Extremely Long-Named Backing Band`,
        firstBy: 'Marisol Tennant-Featherstonehaugh',
        imageUrl: i % 2 ? null : x.imageUrl,
      }))}
    />
  ),
};
export const Label: Story = { render: () => <OfficeLabelCard label="friday-feeling" seed={seed} reducedMotion /> };
export const LabelUnrevealed: Story = {
  render: () => <OfficeLabelCard label="genre-tourists" seed={seed} reducedMotion={false} />,
};

// Real-data variants: production numbers are 5 to 6 digits and the words are long.
export const TotalsRealData: Story = {
  render: () => (
    <TotalsCard
      office={{ ...office, totalQueues: 16363, uniqueTracks: 4210, queuers: 38 }}
      since="February to November 2026"
      seed={seed}
      {...motion}
    />
  ),
};
export const TotalsSixDigits: Story = {
  render: () => (
    <TotalsCard office={{ ...office, totalQueues: 123456 }} since="February to November 2026" seed={seed} {...motion} />
  ),
};
export const BusiestWednesdays: Story = {
  render: () => <BusiestCard busiest={{ weekday: 2, hour: 15, queues: 574 }} seed={seed} {...motion} />,
};
export const BusiestWednesdaysAnimated: Story = {
  render: () => (
    <BusiestCard busiest={{ weekday: 2, hour: 15, queues: 574 }} seed={seed} active reducedMotion={false} />
  ),
};
