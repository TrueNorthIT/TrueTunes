import type { ReactNode } from 'react';
import styles from './retro.module.css';

/** A laminated "Employee of the Month" frame: drawing pin, paper inside, a light sheen sweeping over the laminate. */
export function Laminated({
  children,
  active = true,
  reducedMotion,
  className,
}: {
  children: ReactNode;
  active?: boolean;
  reducedMotion: boolean;
  className?: string;
}) {
  const anim = active && !reducedMotion;
  return (
    <div className={`${styles.laminated} ${anim ? styles.laminatedAnim : ''} ${className ?? ''}`}>
      <span className={styles.pin} aria-hidden="true" />
      <div className={styles.laminatedPaper}>{children}</div>
      <span className={styles.sheen} aria-hidden="true" />
    </div>
  );
}
