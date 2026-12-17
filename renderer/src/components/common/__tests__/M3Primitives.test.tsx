import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ButtonGroup } from '../ButtonGroup';
import { SplitButton } from '../SplitButton';
import { SectionCard } from '../SectionCard';
import { PillButton } from '../PillButton';

describe('ButtonGroup', () => {
  const items = [
    { value: 'a', label: 'A' },
    { value: 'b', label: 'B' },
  ];
  it('marks the selected item and reports a change', async () => {
    const onChange = vi.fn();
    render(<ButtonGroup aria-label="Pick" items={items} value="a" onChange={onChange} />);
    expect(screen.getByRole('group', { name: 'Pick' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'A' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'B' }).getAttribute('aria-pressed')).toBe('false');
    await userEvent.click(screen.getByRole('button', { name: 'B' }));
    expect(onChange).toHaveBeenCalledWith('b');
  });
});

describe('SplitButton', () => {
  const setup = () => {
    const onClick = vi.fn();
    const onSelect = vi.fn();
    render(
      <SplitButton
        onClick={onClick}
        menuLabel="More"
        items={[
          { label: 'One', onSelect },
          { label: 'Two', onSelect: vi.fn() },
        ]}
      >
        Main
      </SplitButton>
    );
    return { onClick, onSelect };
  };

  it('runs the main action without opening the menu', async () => {
    const { onClick } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Main' }));
    expect(onClick).toHaveBeenCalled();
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('follows the menu button pattern', async () => {
    const { onSelect } = setup();
    const trigger = screen.getByRole('button', { name: 'More' });
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    trigger.focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('menuitem', { name: 'One' })).toBe(document.activeElement);
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Two' })).toBe(document.activeElement);
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'One' })).toBe(document.activeElement);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalled();
    expect(screen.queryByRole('menu')).toBeNull();
  });
});

describe('additive M3 props', () => {
  it('leaves PillButton and SectionCard unchanged by default', () => {
    const { container } = render(
      <SectionCard title="T">
        <PillButton>Go</PillButton>
      </SectionCard>
    );
    expect(container.querySelector('section')!.className).not.toMatch(/expressive/);
    expect(screen.getByRole('button', { name: 'Go' }).className).not.toMatch(/morph/);
  });
  it('opts in with expressive and morph', () => {
    const { container } = render(
      <SectionCard title="T" expressive>
        <PillButton morph>Go</PillButton>
      </SectionCard>
    );
    expect(container.querySelector('section')!.className).toMatch(/expressive/);
    expect(screen.getByRole('button', { name: 'Go' }).className).toMatch(/morph/);
  });
});
