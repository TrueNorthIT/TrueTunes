import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { covers } from '../../../.storybook/fixtures';
import { Carousel, type CarouselProps } from './Carousel';
import { ImageTile } from './ImageTile';
import { PillButton } from './PillButton';

const art = Object.values(covers);

const tiles = (n: number) =>
  Array.from({ length: n }, (_, i) => (
    <div key={i} style={{ flex: 'none', width: '11em' }}>
      <ImageTile title={`Album ${i + 1}`} sub="Maya Rowan" imageUrl={art[i % art.length]} onOpen={fn()} />
    </div>
  ));

const meta = {
  title: 'Common/Carousel',
  component: Carousel,
  args: { title: 'Made for you', children: tiles(12) },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: '48em' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Carousel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Overflowing: Story = {};
/** Nothing to scroll, so no arrows. */
export const FewItems: Story = { args: { children: tiles(3) } };
export const WithActions: Story = { args: { actions: <PillButton>New playlist</PillButton> } };
export const NoTitle: Story = { args: { title: undefined } };
export const WideGap: Story = { args: { gap: '40px' } };
function SearchCarousel(args: CarouselProps) {
  const [value, setValue] = useState('');
  return (
    <Carousel
      {...args}
      search={{
        value,
        onChange: setValue,
        placeholder: 'Search albums',
        status: value ? 'searching tracks…' : undefined,
      }}
    />
  );
}
export const WithSearch: Story = { render: (args) => <SearchCarousel {...args} /> };

const bigTiles = (n: number) =>
  Array.from({ length: n }, (_, i) => (
    <div key={i} style={{ width: '11.5em', height: '11.5em' }}>
      <ImageTile expressive title={`Album ${i + 1}`} sub="Maya Rowan" imageUrl={art[i % art.length]} onOpen={fn()} />
    </div>
  ));
// A hero item fills the row, so its child has no fixed width (the carousel gives it 100%).
const heroCards = (n: number) =>
  Array.from({ length: n }, (_, i) => (
    <button
      key={i}
      type="button"
      onClick={fn()}
      style={{
        height: '12em',
        border: 'none',
        borderRadius: 'var(--shape-xl, 28px)',
        backgroundImage: `url("${art[i % art.length]}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        display: 'flex',
        alignItems: 'flex-end',
        padding: '1em',
        color: 'var(--on-art, #fff)',
        font: 'inherit',
        fontWeight: 600,
        cursor: 'pointer',
      }}
    >
      Album {i + 1}
    </button>
  ));
/** M3 multi-browse: the item at either edge is masked down toward a small peek. */
export const MultiBrowse: Story = { args: { variant: 'multi-browse', gap: '12px', children: bigTiles(12) } };
/** M3 uncontained: free scroll, items stay whole until the edge cuts the last. */
export const Uncontained: Story = { args: { variant: 'uncontained', gap: '16px', children: tiles(12) } };
/** M3 hero: one large item with the next peeking. */
export const Hero: Story = { args: { variant: 'hero', gap: '8px', children: heroCards(5) } };
