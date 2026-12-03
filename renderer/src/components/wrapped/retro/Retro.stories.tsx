import type { Meta, StoryObj } from '@storybook/react-vite';
import { StoryFrame } from '../storyFrame';
import {
  BoardRow,
  DepartureBoard,
  IdBadge,
  Lanyard,
  Laminated,
  LedCounter,
  MemoEnvelope,
  Noticeboard,
  PhotocopierSweep,
  Plate,
  PostIt,
  Receipt,
  ReceiptBarcode,
  ReceiptLine,
  ReceiptNote,
  ReceiptRule,
  ReceiptTitle,
  SplitFlap,
  Stamp,
} from '.';

// The retro office kit that every Wrapped card is built from. Stories run with reduced motion so they are
// deterministic (every end state shown at once); the live player animates them.
const still = { active: true, reducedMotion: true };

const meta = {
  title: 'Wrapped/Retro kit',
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

const nightFrame = (Story: () => React.ReactElement) => (
  <StoryFrame section="me">
    <Story />
  </StoryFrame>
);

const receipt = (
  <Receipt {...still}>
    <ReceiptTitle>TrueTunes Plc</ReceiptTitle>
    <ReceiptNote>Your year, itemised</ReceiptNote>
    <ReceiptRule />
    <ReceiptLine label="Tracks queued" value="412" index={0} />
    <ReceiptLine label="Hours of airtime" value="31.5" index={1} />
    <ReceiptRule />
    <ReceiptLine label="Total" value="412" strong index={2} />
    <ReceiptNote>Thank you for your custom</ReceiptNote>
    <ReceiptBarcode />
  </Receipt>
);

export const ReceiptOffice: Story = { render: () => receipt };
export const ReceiptAfterHours: Story = { decorators: [nightFrame], render: () => receipt };

export const PostIts: Story = {
  render: () => (
    <Noticeboard>
      <PostIt {...still} animate={false}>
        Most queued
        <b>Friday</b>
      </PostIt>
      <PostIt tone="pink" tilt={2.2}>
        Longest streak
        <b>12 days</b>
      </PostIt>
      <PostIt tone="green" tilt={1.6}>
        Busiest hour
        <b>3pm</b>
      </PostIt>
    </Noticeboard>
  ),
};

export const Stamps: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: '2em' }}>
      <Stamp>HR approved</Stamp>
      <Stamp tone="red">Rejected</Stamp>
    </div>
  ),
};

export const SplitFlaps: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: '1em' }}>
      <SplitFlap text="2026" size="lg" reducedMotion />
      <SplitFlap text="Mr Brightside" reducedMotion />
    </div>
  ),
};

export const Departures: Story = {
  render: () => (
    <DepartureBoard title="Departures: top tracks" now="Now boarding: 14:05">
      <BoardRow rank={1} text="Mr Brightside" meta="212 queues" gate="A1" reducedMotion />
      <BoardRow rank={2} text="Dancing Queen" meta="180 queues" gate="A2" reducedMotion />
      <BoardRow rank={3} text="A very long track title that must be trimmed" meta="96 queues" reducedMotion />
    </DepartureBoard>
  ),
};

export const Led: Story = { render: () => <LedCounter value={12480} label="Tracks queued" {...still} /> };

export const LaminatedFrame: Story = {
  render: () => (
    <Laminated {...still}>
      <p>Employee of the month</p>
      <h2>Wren Calloway</h2>
    </Laminated>
  ),
};

export const PlateWithSticker: Story = {
  render: () => (
    <Plate sticker="Hello my name is">
      <strong>The office&apos;s 2026</strong>
    </Plate>
  ),
};

export const LanyardBadge: Story = {
  decorators: [nightFrame],
  render: () => (
    <Lanyard {...still}>
      <IdBadge band="Staff" initials="WC">
        <p>Wren Calloway</p>
      </IdBadge>
    </Lanyard>
  ),
};

export const MemoOpen: Story = {
  decorators: [nightFrame],
  render: () => (
    <MemoEnvelope reducedMotion meta="To: Wren / Re: your year">
      <p>You have been promoted to Chief Queue Officer.</p>
    </MemoEnvelope>
  ),
};

/** Motion allowed: the sealed envelope waits for a tap. */
export const MemoSealed: Story = {
  decorators: [nightFrame],
  render: () => (
    <MemoEnvelope reducedMotion={false} prompt="Open internal mail">
      <p>You have been promoted to Chief Queue Officer.</p>
    </MemoEnvelope>
  ),
};

export const Sweep: Story = { render: () => <PhotocopierSweep trigger="a" reducedMotion={false} /> };
