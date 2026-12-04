import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { StoryFrame } from '../storyFrame';
import { CardShell } from '../primitives/CardShell';
import { PlaylistForm, TakeHomeCard } from './TakeHomeCard';
import { TAKE_HOME_SUB, TAKE_HOME_TITLE } from './takeHomeCopy';
import { ALL_THREE, DISCOVERIES, EMPTY_DISCOVERIES, TOP_100, YEAR_IN_12 } from './takeHomeFixtures';
import type { QueueState, SaveState, TakeHomePlaylist } from './useTakeHome';

// The take-home playlists card. The live stories use the mock backend: Save answers with a made-up playlist and Queue
// only asks (the queue provider here is a no-op), so nothing reaches Sonos or the network.
const motion = { active: true, reducedMotion: true };

const meta = {
  title: 'Wrapped/Take-home playlists',
  decorators: [
    (Story) => (
      <StoryFrame section="me">
        <Story />
      </StoryFrame>
    ),
  ],
  parameters: { backend: 'mock' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const AllThree: Story = {
  render: () => <TakeHomeCard playlists={ALL_THREE} year={2026} {...motion} />,
};

export const EmptyPlaylistSkipped: Story = {
  render: () => <TakeHomeCard playlists={[TOP_100, YEAR_IN_12, EMPTY_DISCOVERIES]} year={2026} {...motion} />,
};

/** One form with fixed state, for the states a live click passes through too fast to catch. */
function Fixed({
  playlist = TOP_100,
  title = 'Office Top 100 of 2026',
  save = { status: 'idle' },
  queue = { status: 'idle' },
}: {
  playlist?: TakeHomePlaylist;
  title?: string;
  save?: SaveState;
  queue?: QueueState;
}) {
  return (
    <CardShell kicker={TAKE_HOME_TITLE.kicker} heading={TAKE_HOME_TITLE.heading} sub={TAKE_HOME_SUB}>
      <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
        <PlaylistForm
          index={0}
          playlist={playlist}
          title={title}
          blurb="The hundred most-queued songs, in order."
          save={save}
          queue={queue}
          onSave={fn()}
          onAskQueue={fn()}
          onCancelQueue={fn()}
          onConfirmQueue={fn()}
        />
      </ul>
    </CardShell>
  );
}

export const Saving: Story = { render: () => <Fixed save={{ status: 'saving' }} /> };
export const Saved: Story = { render: () => <Fixed save={{ status: 'saved', playlistId: 'pl-mock-new' }} /> };
export const SaveFailed: Story = {
  render: () => <Fixed save={{ status: 'failed', error: 'Name too long (max 200 chars)' }} />,
};
export const QueueConfirm: Story = { render: () => <Fixed queue={{ status: 'confirm' }} /> };
export const Queuing: Story = {
  render: () => <Fixed queue={{ status: 'queuing', done: 41, total: 100 }} />,
};
export const Queued: Story = { render: () => <Fixed queue={{ status: 'queued', total: 100 }} /> };
export const LongNamesNoArt: Story = {
  render: () => (
    <Fixed
      playlist={{
        ...DISCOVERIES,
        tracks: DISCOVERIES.tracks.map((t) => ({
          ...t,
          imageUrl: null,
          trackName: `${t.trackName} (Extended Anniversary Remaster With A Very Long Subtitle)`,
        })),
      }}
      title="Office discoveries"
    />
  ),
};
