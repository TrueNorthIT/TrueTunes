import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import styles from './SplitButton.module.css';

export interface SplitButtonItem {
  label: ReactNode;
  onSelect: () => void;
  disabled?: boolean;
}

interface Props {
  /** The main action's label. */
  children: ReactNode;
  onClick: () => void;
  /** The menu behind the chevron: the other actions. */
  items: SplitButtonItem[];
  /** Names the chevron button, e.g. "More queue options". */
  menuLabel: string;
  variant?: 'primary' | 'ghost';
  disabled?: boolean;
  className?: string;
}

const ENABLED_ITEMS = '[role=menuitem]:not(:disabled)';

/**
 * M3 split button: a main action and a menu trigger 2px apart. Outer corners are full, the seam corners --shape-xs
 * at rest and --shape-md on hover and press, and the open trigger is a full pill. The trigger follows the ARIA menu
 * button pattern: Enter, Space or Down opens on the first item, Up on the last; Up, Down, Home and End move;
 * Escape closes and returns focus to the trigger; Tab or a click outside closes.
 */
export function SplitButton({ children, onClick, items, menuLabel, variant = 'ghost', disabled, className }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const menuId = useId();

  const focusItem = (i: number) => {
    const els = [...(menu.current?.querySelectorAll<HTMLElement>(ENABLED_ITEMS) ?? [])];
    if (els.length) els[(i + els.length) % els.length]?.focus();
  };

  useEffect(() => {
    if (!open) return;
    focusItem(first.current ? 0 : -1);
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) trigger.current?.focus();
  };

  const onTriggerKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      first.current = e.key === 'ArrowDown';
      setOpen(true);
    }
  };

  const onMenuKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const els = [...e.currentTarget.querySelectorAll<HTMLElement>(ENABLED_ITEMS)];
    const i = els.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      close(true);
    } else if (e.key === 'Tab') close(false);
    else if (e.key === 'ArrowDown') {
      e.preventDefault();
      focusItem(i + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      focusItem(i - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      focusItem(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      focusItem(-1);
    }
  };

  return (
    <div ref={root} className={[styles.root, className].filter(Boolean).join(' ')}>
      <div className={`${styles.split} ${styles[variant]}`}>
        <button type="button" className={`${styles.main} ${styles.part}`} onClick={onClick} disabled={disabled}>
          {children}
        </button>
        <button
          ref={trigger}
          type="button"
          className={`${styles.chevron} ${styles.part} ${open ? styles.open : ''}`}
          aria-label={menuLabel}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          disabled={disabled}
          onClick={() => {
            first.current = true;
            setOpen((o) => !o);
          }}
          onKeyDown={onTriggerKey}
        >
          <ChevronDown size={18} aria-hidden="true" />
        </button>
      </div>
      {open && (
        <div ref={menu} id={menuId} role="menu" aria-label={menuLabel} className={styles.menu} onKeyDown={onMenuKey}>
          {items.map((item, i) => (
            <button
              key={i}
              type="button"
              role="menuitem"
              tabIndex={-1}
              disabled={item.disabled}
              className={styles.item}
              onClick={() => {
                close(true);
                item.onSelect();
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
