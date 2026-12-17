import type { ReactNode } from 'react';
import styles from './ButtonGroup.module.css';

export interface ButtonGroupItem<T extends string = string> {
  value: T;
  label: ReactNode;
  /** Optional leading icon. */
  icon?: ReactNode;
  disabled?: boolean;
}

interface Props<T extends string> {
  items: ButtonGroupItem<T>[];
  /** The selected item's value. */
  value: T;
  onChange: (value: T) => void;
  /** Names the group for assistive tech. */
  'aria-label': string;
  className?: string;
}

/**
 * M3 connected button group: a single-choice row of buttons 2px apart. Outer corners are full pills, inner corners
 * --shape-sm (--shape-xs while pressed), and the selected item morphs to a full pill. Each item is a toggle
 * button (aria-pressed), reached with Tab.
 */
export function ButtonGroup<T extends string>({ items, value, onChange, className, ...rest }: Props<T>) {
  return (
    <div role="group" aria-label={rest['aria-label']} className={[styles.group, className].filter(Boolean).join(' ')}>
      {items.map((item, i) => {
        const pos =
          items.length === 1 ? styles.only : i === 0 ? styles.first : i === items.length - 1 ? styles.last : '';
        const selected = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            aria-pressed={selected}
            disabled={item.disabled}
            className={[styles.item, pos, selected ? styles.selected : ''].filter(Boolean).join(' ')}
            onClick={() => onChange(item.value)}
          >
            {item.icon}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
