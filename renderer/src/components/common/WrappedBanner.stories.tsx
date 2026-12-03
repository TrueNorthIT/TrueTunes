import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { WrappedBanner } from './WrappedBanner';

const meta = {
  title: 'Common/WrappedBanner',
  component: WrappedBanner,
  args: { year: 2026, onOpen: fn() },
} satisfies Meta<typeof WrappedBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
