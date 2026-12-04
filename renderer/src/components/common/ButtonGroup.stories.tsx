import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ButtonGroup } from './ButtonGroup';

const ranges = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
];

function Demo() {
  const [value, setValue] = useState('month');
  return <ButtonGroup aria-label="Range" items={ranges} value={value} onChange={setValue} />;
}

const meta = { title: 'Common/ButtonGroup', component: ButtonGroup } satisfies Meta<typeof ButtonGroup>;
export default meta;
type Story = StoryObj<typeof meta>;

const noop = () => {};
const base = { 'aria-label': 'Range', items: ranges, onChange: noop };

/** First item selected: a full pill, the others keep the 8px inner corners. */
export const SelectedFirst: Story = { args: { ...base, value: 'week' } };
export const SelectedMiddle: Story = { args: { ...base, value: 'month' } };
export const SelectedLast: Story = { args: { ...base, value: 'year' } };
export const WithDisabled: Story = {
  args: { ...base, value: 'week', items: [...ranges.slice(0, 2), { ...ranges[2], disabled: true }] },
};
/** Press and hold an item: its inner corners drop to 4px. Click another to see the selection morph. */
export const Interactive: Story = { args: { ...base, value: 'month' }, render: () => <Demo /> };
