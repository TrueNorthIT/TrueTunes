import type { CSSProperties, ReactNode } from 'react';
import styles from './file.module.css';

/**
 * An index card for one track, artist or person: the title is big, the artist under it, and an optional
 * figure (a count with a plain label) on the right. `rank` is a small tab. Deals in from the top when `animate`.
 */
export function IndexCard({
  rank,
  art,
  title,
  sub,
  figure,
  figureLabel,
  tilt = 0,
  index = 0,
  animate = false,
}: {
  rank?: number;
  /** Artwork or a PersonAvatar, about 56px. */
  art?: ReactNode;
  title: string;
  sub?: string;
  figure?: ReactNode;
  /** What the figure counts ("times requested"). */
  figureLabel?: string;
  /** Degrees, small. */
  tilt?: number;
  /** Position in the stack: delays the deal. */
  index?: number;
  animate?: boolean;
}) {
  return (
    <li
      className={`${styles.icard} ${animate ? styles.deal : ''}`}
      style={{ '--r': `${tilt}deg`, '--i': index } as CSSProperties}
    >
      {rank !== undefined && <span className={styles.rankTab}>{rank}</span>}
      {art && <span className={styles.icardArt}>{art}</span>}
      <span className={styles.icardText}>
        <span className={styles.icardTitle} title={title}>
          {title}
        </span>
        {sub && (
          <span className={styles.icardSub} title={sub}>
            {sub}
          </span>
        )}
      </span>
      {figure !== undefined && (
        <span className={styles.icardFigure}>
          <span className={styles.icardNumber}>{figure}</span>
          {figureLabel && <span className={styles.icardNumberLabel}>{figureLabel}</span>}
        </span>
      )}
    </li>
  );
}

/** The ordered tray the IndexCards sit in. */
export function IndexTray({ children, label }: { children: ReactNode; label: string }) {
  return (
    <ol className={styles.tray} aria-label={label}>
      {children}
    </ol>
  );
}
