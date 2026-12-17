import type { Meta, StoryObj } from '@storybook/react-vite';
import { PageProviders, pageParameters } from '../../../.storybook/pageStory';
import { WrappedPanel } from './WrappedPanel';

// TrueTunes Wrapped: the full-screen, tap-through year in review, against the mock backend (Wren Calloway has a
// personal section). Navigate and play with the quiz in the story; nothing here reaches Sonos.

const meta = { title: 'Pages/Wrapped', parameters: pageParameters('/wrapped') } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <PageProviders>
      <WrappedPanel />
    </PageProviders>
  ),
};
