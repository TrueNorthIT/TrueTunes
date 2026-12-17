import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { SplitButton } from './SplitButton';

const meta = {
  title: 'Common/SplitButton',
  component: SplitButton,
  args: {
    children: 'Queue all',
    onClick: fn(),
    menuLabel: 'More queue options',
    items: [
      { label: 'Play next', onSelect: fn() },
      { label: 'Add to playlist', onSelect: fn() },
      { label: 'Clear picks', onSelect: fn(), disabled: true },
    ],
  },
  decorators: [
    (Story) => (
      <div style={{ minHeight: '11em' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SplitButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ghost: Story = {};
export const Primary: Story = { args: { variant: 'primary' } };
export const Disabled: Story = { args: { disabled: true } };
/** Menu open: the trigger is a full pill and the menu has focus on its first item. */
export const MenuOpen: Story = {
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('button', { name: 'More queue options' }));
    await expect(c.getByRole('menuitem', { name: 'Play next' })).toHaveFocus();
  },
};
