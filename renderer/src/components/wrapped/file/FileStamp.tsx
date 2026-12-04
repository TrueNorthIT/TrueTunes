import type { CSSProperties, ReactNode } from 'react';
import styles from './file.module.css';

/** The rubber stamp: the one red thing on a card, used for the person's type. Slams down when `animate`. */
export function FileStamp({
  children,
  animate = false,
  tilt = -6,
  className,
}: {
  children: ReactNode;
  /** Play the slam (pass `active && !reducedMotion`); false shows the final stamp. */
  animate?: boolean;
  /** Degrees; negative leans left. */
  tilt?: number;
  className?: string;
}) {
  return (
    <span
      className={`${styles.stamp} ${animate ? styles.stampAnim : ''} ${className ?? ''}`}
      style={{ '--rot': `${tilt}deg` } as CSSProperties}
    >
      {children}
    </span>
  );
}
