import type { Meta, StoryObj } from '@storybook/react-vite';
import { SummaryCard } from '../SummaryCard';
import { StoryFrame } from '../storyFrame';
import type { SummaryModel } from '../cardTypes';
import { Field, FieldGrid, FileStamp, IndexCard, IndexTray, PersonnelTitleCard, RecordCard } from '.';

// The personnel-file kit and the two cards built only from it. Stories run with reduced motion (every end state at
// once); the player animates them.
const still = { active: true, reducedMotion: true };

const meta = {
  title: 'Wrapped/Personnel file kit',
  decorators: [
    (Story) => (
      <StoryFrame section="me">
        <div style={{ padding: '1.5em 0' }}>
          <Story />
        </div>
      </StoryFrame>
    ),
  ],
  parameters: { backend: 'mock' },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const model: SummaryModel = {
  year: 2026,
  name: 'Priya Example',
  queues: 1284,
  share: 14,
  rank: 3,
  of: 41,
  topTracks: [
    { title: 'Midnight City', artist: 'M83', imageUrl: null },
    { title: 'Dreams', artist: 'Fleetwood Mac', imageUrl: null },
    { title: 'Africa', artist: 'Toto', imageUrl: null },
  ],
  topArtists: [
    { name: 'M83', imageUrl: null },
    { name: 'Fleetwood Mac', imageUrl: null },
    { name: 'Toto', imageUrl: null },
  ],
  labelTitle: 'The Explorer',
  labelEmoji: null,
  tagline: 'Always one more song.',
  period: 'April to November 2026',
};

export const TitleCard: Story = {
  render: () => <PersonnelTitleCard {...still} name="Priya Example" year={2026} period="April to November 2026" />,
};
export const TitleCardLongName: Story = {
  render: () => (
    <PersonnelTitleCard
      {...still}
      name="Maximilian Alexander Example-Longname-Smythe the Third"
      year={2026}
      period="April to November 2026"
    />
  ),
};

export const Record: Story = {
  render: () => (
    <RecordCard code="Form TT60" title="Annual return" sub="April to November 2026">
      <FieldGrid>
        <Field size="xl" label="Songs queued" value="1,284" />
        <Field size="xl" label="Share of the office" value="14%" />
        <Field size="xl" label="League position" value="3rd of 41" />
      </FieldGrid>
      <FieldGrid columns={1}>
        <Field label="Queuer type" value="The Explorer" />
        <Field size="md" label="Note" value="Always one more song." />
      </FieldGrid>
    </RecordCard>
  ),
};

export const IndexCards: Story = {
  render: () => (
    <IndexTray label="Most requested tracks">
      <IndexCard rank={1} title="Midnight City" sub="M83" figure={58} figureLabel="times requested" tilt={-1.5} />
      <IndexCard
        rank={2}
        index={1}
        title="An Extremely Long Track Title That Keeps Going Well Past The Edge Of Any Sensible Row"
        sub="The Unnecessarily Long-Named Philharmonic Orchestra"
        figure={47}
        figureLabel="times requested"
        tilt={1}
      />
    </IndexTray>
  ),
};

export const Stamp: Story = { render: () => <FileStamp>The Explorer</FileStamp> };

export const Summary: Story = {
  render: () => <SummaryCard model={model} download={<button type="button">Download your file</button>} />,
};
export const SummaryLongNames: Story = {
  render: () => (
    <SummaryCard
      model={{
        ...model,
        name: 'Maximilian Alexander Example-Longname-Smythe the Third',
        labelTitle: 'The Unrepentant Lyrical Archaeologist',
        topTracks: model.topTracks.map((t) => ({
          ...t,
          title: 'An Extremely Long Track Title That Keeps Going Well Past The Edge (Deluxe Remastered)',
          artist: 'The Unnecessarily Long-Named Philharmonic Orchestra',
        })),
      }}
      download={<button type="button">Download your file</button>}
    />
  ),
};
export const SummaryNoShare: Story = {
  render: () => <SummaryCard model={{ ...model, share: null, labelTitle: null }} />,
};
