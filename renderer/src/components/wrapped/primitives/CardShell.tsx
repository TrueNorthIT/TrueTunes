import type { ReactNode } from 'react';
import styles from './primitives.module.css';

interface Props {
  /** Small line above the heading ("Top tracks"). */
  kicker?: string;
  heading: ReactNode;
  /** A playful sentence under the heading. */
  sub?: ReactNode;
  children?: ReactNode;
  /** Centre everything (title and number cards). */
  centered?: boolean;
}

/** The frame every Wrapped card renders inside. The section gradient is behind it (the panel draws that). */
export function CardShell({ kicker, heading, sub, children, centered }: Props) {
  return (
    <div className={`${styles.shell} ${centered ? styles.centered : ''}`}>
      {kicker && <p className={`${styles.kicker} ${styles.rise}`}>{kicker}</p>}
      <h2 className={`${styles.heading} ${styles.rise}`}>{heading}</h2>
      {sub && <p className={`${styles.sub} ${styles.rise}`}>{sub}</p>}
      {children}
    </div>
  );
}
