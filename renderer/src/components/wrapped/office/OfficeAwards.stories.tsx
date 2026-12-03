import type { Meta, StoryObj } from '@storybook/react-vite';
import { wrapped } from '../../../test/fixtures/azure';
import { StoryFrame } from '../storyFrame';
import { QuizAnswers } from './quizAnswers';
import { AwardCard, QuizCard, QueuedleCard } from './OfficeAwards';

// The retro office awards, staff survey and Queuedle results board. Invented office from the mock backend.
const office = wrapped().office;
const seed = 'story';
const track = office.topTracks[0];

const meta = {
  title: 'Wrapped/Office awards',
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

export const Earworm: Story = {
  render: () => <AwardCard id="earworm" award={office.awards.earworm!} seed={seed} active />,
};
export const EarlyBird: Story = {
  render: () => <AwardCard id="earlyBird" award={{ userId: 'Marisol Tennant', value: 7 }} seed={seed} active />,
};
export const NightOwl: Story = {
  render: () => <AwardCard id="nightOwl" award={{ userId: 'Tamsin Okoro-Vale', value: 23 }} seed={seed} active />,
};
export const Longest: Story = {
  render: () => (
    <AwardCard id="longestTrack" award={{ userId: 'Bram Heslop', value: 662_000, track }} seed={seed} active />
  ),
};
export const Shortest: Story = {
  render: () => (
    <AwardCard id="shortestTrack" award={{ userId: 'Idris Quennell', value: 48_000, track }} seed={seed} active />
  ),
};
export const MostExplicit: Story = {
  render: () => <AwardCard id="mostExplicit" award={{ userId: 'Idris Quennell', value: 62 }} seed={seed} active />,
};
export const LongNamesNoArt: Story = {
  render: () => (
    <AwardCard
      id="longestTrack"
      award={{
        userId: 'Bartholomew Featherstonehaugh-Cholmondeley',
        value: 662_000,
        track: {
          ...track,
          imageUrl: null,
          trackName: `${track.trackName} (Extended Anniversary Remaster With A Very Long Subtitle)`,
        },
      }}
      seed={seed}
      active
    />
  ),
};
export const Quiz: Story = { render: () => <QuizCard id="story-quiz" question={office.quiz[0]} seed={seed} active /> };
export const QuizNoArt: Story = {
  render: () => (
    <QuizCard
      id="story-quiz-noart"
      question={{ ...office.quiz[0], track: { ...office.quiz[0].track, imageUrl: null } }}
      seed={seed}
      active
    />
  ),
};
const q = office.quiz[0];
// A pre-answered question: the panel's QuizAnswers context carries the pick, so no click is needed.
const answered = (id: string, pick: string) => (
  <QuizAnswers.Provider value={{ answers: { [id]: pick }, set: () => {} }}>
    <QuizCard id={id} question={q} seed={seed} active />
  </QuizAnswers.Provider>
);
export const QuizAnsweredRight: Story = { render: () => answered('story-quiz-right', q.answer) };
export const QuizAnsweredWrong: Story = {
  render: () =>
    answered(
      'story-quiz-wrong',
      q.choices.find((c) => c !== q.answer)!
    ),
};
export const Queuedle: Story = {
  render: () => (
    <QueuedleCard
      q={{ games: 412, players: 17, champion: { userName: 'Marisol Tennant', avg: 78.4, games: 41 } }}
      seed={seed}
      active
      reducedMotion={false}
    />
  ),
};
export const QueuedleReducedMotion: Story = {
  render: () => (
    <QueuedleCard
      q={{
        games: 412,
        players: 17,
        champion: { userName: 'Bartholomew Featherstonehaugh-Cholmondeley', avg: 78.4, games: 41 },
      }}
      seed={seed}
      active
      reducedMotion
    />
  ),
};
export const QueuedleNoChampion: Story = {
  render: () => <QueuedleCard q={{ games: 12, players: 3, champion: null }} seed={seed} active reducedMotion />,
};
