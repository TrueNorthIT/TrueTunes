import type { CSSProperties, ReactNode } from 'react';
import styles from './retro.module.css';

/** A Post-it note. `tilt` is degrees; `index` staggers its pop when `animate`. */
export function PostIt({
  children,
  tone = 'yellow',
  tilt = -2,
  className,
  animate = false,
  index = 0,
}: {
  children: ReactNode;
  tone?: 'yellow' | 'pink' | 'green';
  tilt?: number;
  className?: string;
  animate?: boolean;
  index?: number;
}) {
  const toneClass = tone === 'pink' ? styles.postitPink : tone === 'green' ? styles.postitGreen : '';
  return (
    <div
      className={`${styles.postit} ${toneClass} ${animate ? styles.postitAnim : ''} ${className ?? ''}`}
      style={{ '--tilt': `${tilt}deg`, '--i': index } as CSSProperties}
    >
      {children}
    </div>
  );
}

/** A rubber stamp ("HR APPROVED"). Bangs down when `animate`. */
export function Stamp({
  children,
  tone = 'green',
  animate = false,
  className,
  style,
}: {
  children: ReactNode;
  tone?: 'green' | 'red';
  animate?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      className={`${styles.stamp} ${tone === 'red' ? styles.stampRed : ''} ${animate ? styles.stampAnim : ''} ${className ?? ''}`}
      style={style}
    >
      {children}
    </span>
  );
}

/** A teal sign plate for headings; `sticker` is the "HELLO my name is" tag stuck on its corner. */
export function Plate({
  children,
  sticker,
  className,
}: {
  children: ReactNode;
  sticker?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`${styles.plate} ${className ?? ''}`}>
      {children}
      {sticker && <span className={styles.sticker}>{sticker}</span>}
    </div>
  );
}

/** A pin board for Post-its: three columns of notes (two on phones) on a dotted board; a short last row centres. */
export function Noticeboard({ children }: { children: ReactNode }) {
  return <div className={styles.noticeboard}>{children}</div>;
}
