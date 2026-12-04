import type { ReactElement } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { displayNameKeys } from '../../hooks/useDisplayName';
import { WrappedBanner } from './WrappedBanner';

/** Seeds the signed-in name before the banner reads it. */
function withName(name: string | null) {
  return function Seed(Story: () => ReactElement) {
    useQueryClient().setQueryData(displayNameKeys.all, name);
    return <Story />;
  };
}

const meta = {
  title: 'Common/WrappedBanner',
  component: WrappedBanner,
  args: { year: 2026, onOpen: fn() },
  decorators: [withName('Priya Example')],
} satisfies Meta<typeof WrappedBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LongName: Story = {
  decorators: [withName('Maximilian Alexander Featherstonehaugh-Cholmondeley Example')],
};

/** The 390px phone layout: the memo wraps and the button runs full width. */
export const Phone: Story = {
  decorators: [
    (Story) => (
      <div style={{ width: 390 }}>
        <Story />
      </div>
    ),
  ],
};
