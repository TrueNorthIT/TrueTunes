import { Children, useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import styles from './Carousel.module.css';

/**
 * default: today's plain scroll row.
 * multi-browse: items of one large size; the one cut off at either edge is masked down toward a small peek.
 * hero: one large item fills the row, the next peeks beside it.
 * uncontained: items keep one size and scroll freely; the row's edge simply cuts the last one.
 */
export type CarouselVariant = 'default' | 'multi-browse' | 'hero' | 'uncontained';

/** Smallest a masked edge item shrinks to, in px (M3 small item: 40-56dp). */
const SMALL_ITEM_MIN = 40;

export interface CarouselProps {
  /** Expressive layout (snap, masked edge items, springy settling). Omit for the plain row. */
  variant?: CarouselVariant;
  /** Section heading (h2). Header is omitted when neither title nor actions is given, arrows then sit alone. */
  title?: ReactNode;
  /** Extra header controls (e.g. "+ New"), rendered just left of the arrows. */
  actions?: ReactNode;
  /** Gap between children, any CSS length. Default 14px. */
  gap?: string;
  /** Extra class on the outer wrapper. */
  className?: string;
  /** Style on the scroll row (e.g. a CSS custom property such as --card-size). */
  rowStyle?: CSSProperties;
  /** Optional compact search box in the header, right after the title. */
  search?: {
    value: string;
    onChange: (v: string) => void;
    placeholder?: string;
    onFocus?: () => void;
    /** Small muted text after the input, e.g. "searching tracks…". */
    status?: ReactNode;
  };
  children: ReactNode;
}

export function Carousel({
  title,
  actions,
  gap = '14px',
  className,
  rowStyle,
  search,
  variant = 'default',
  children,
}: CarouselProps) {
  const expressive = variant !== 'default';
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState({ overflow: false, atStart: true, atEnd: true });

  // multi-browse: an item cut off by the row's edge is clipped to its visible part (never below the small size),
  // so it reads as shrinking while its content stays put. The cut is written to --mask-left/right on the item.
  const mask = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const row = el.getBoundingClientRect();
    Array.from(el.children).forEach((node) => {
      const item = node as HTMLElement;
      const r = item.getBoundingClientRect();
      if (r.width <= 0) return;
      const cutRight = Math.max(0, r.right - row.right);
      const cutLeft = Math.max(0, row.left - r.left);
      const hidden = cutRight + cutLeft;
      const shown = Math.max(SMALL_ITEM_MIN, r.width - hidden);
      const pct = Math.round(((r.width - shown) / r.width) * 1000) / 10;
      // One decimal, not whole %, so an item cut by a few px keeps its rounded corner at the scrollport edge.
      item.style.setProperty('--mask-right', cutRight > 1 ? `${pct}%` : '0%');
      item.style.setProperty('--mask-left', cutLeft > 1 ? `${pct}%` : '0%');
      // Only an item the edge is cutting gets the clip, so a whole item keeps its own corners, rings and shadows.
      if (cutRight > 1 || cutLeft > 1) item.dataset.masked = '';
      else delete item.dataset.masked;
    });
  }, []);

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    if (variant === 'multi-browse' || variant === 'hero') mask();
    const overflow = el.scrollWidth - el.clientWidth > 1;
    const next = {
      overflow,
      atStart: el.scrollLeft <= 1,
      atEnd: el.scrollLeft + el.clientWidth >= el.scrollWidth - 1,
    };
    setState((s) => (s.overflow === next.overflow && s.atStart === next.atStart && s.atEnd === next.atEnd ? s : next));
  }, [variant, mask]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    update();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    ro?.observe(el);
    // children changing size/count changes scrollWidth without resizing the row itself
    Array.from(el.children).forEach((c) => ro?.observe(c));
    return () => ro?.disconnect();
  }, [update, children]);

  const scroll = (dir: -1 | 1) => {
    const el = ref.current;
    if (!el) return;
    // Expressive rows move by whole items so the snap lands on a keyline; the rest by most of a screen.
    const first = expressive ? (el.firstElementChild as HTMLElement | null) : null;
    const stride = first ? first.getBoundingClientRect().width + (parseFloat(getComputedStyle(el).columnGap) || 0) : 0;
    const step = stride > 0 ? Math.max(1, Math.floor((el.clientWidth * 0.9) / stride)) * stride : el.clientWidth * 0.9;
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  return (
    <div className={className}>
      <div className={styles.header}>
        {title != null && <h2 className={styles.title}>{title}</h2>}
        {search && (
          <div className={styles.search}>
            <span className={styles.searchBox}>
              <input
                type="text"
                className={styles.searchInput}
                value={search.value}
                placeholder={search.placeholder ?? 'Search'}
                aria-label={search.placeholder ?? 'Search'}
                onChange={(e) => search.onChange(e.target.value)}
                onFocus={search.onFocus}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && search.value) {
                    e.stopPropagation();
                    search.onChange('');
                  }
                }}
              />
              {search.value && (
                <button
                  type="button"
                  className={styles.searchClear}
                  aria-label="Clear search"
                  onClick={() => search.onChange('')}
                >
                  ✕
                </button>
              )}
            </span>
            {search.status != null && <span className={styles.searchStatus}>{search.status}</span>}
          </div>
        )}
        <div className={styles.controls}>
          {actions}
          {state.overflow && (
            <span className={styles.arrows}>
              <button
                type="button"
                className={styles.arrow}
                aria-label="Scroll left"
                disabled={state.atStart}
                onClick={() => scroll(-1)}
              >
                ‹
              </button>
              <button
                type="button"
                className={styles.arrow}
                aria-label="Scroll right"
                disabled={state.atEnd}
                onClick={() => scroll(1)}
              >
                ›
              </button>
            </span>
          )}
        </div>
      </div>
      <div
        ref={ref}
        className={[styles.row, expressive ? styles.expressive : '', expressive ? styles[variantClass(variant)] : '']
          .filter(Boolean)
          .join(' ')}
        data-variant={expressive ? variant : undefined}
        style={{ gap, ...rowStyle }}
        onScroll={update}
      >
        {expressive
          ? Children.toArray(children).map((child, i) => (
              <div key={i} className={styles.item}>
                {child}
              </div>
            ))
          : children}
      </div>
    </div>
  );
}

function variantClass(v: CarouselVariant): string {
  return v === 'multi-browse' ? 'multiBrowse' : v;
}
