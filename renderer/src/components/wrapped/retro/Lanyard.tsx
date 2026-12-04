import type { ReactNode } from 'react';
import styles from './retro.module.css';

/** The strap and clip, swinging in from the side. Put an IdBadge inside. */
export function Lanyard({
  children,
  active = true,
  reducedMotion,
}: {
  children: ReactNode;
  active?: boolean;
  reducedMotion: boolean;
}) {
  const anim = active && !reducedMotion;
  return (
    <div className={`${styles.lanyard} ${anim ? styles.lanyardAnim : ''}`}>
      <div className={styles.strap} aria-hidden="true" />
      <div className={styles.clip} aria-hidden="true" />
      {children}
    </div>
  );
}

/** The ID badge: slot, neon band, round initials photo, your lines, a barcode. */
export function IdBadge({
  band = 'Staff',
  initials,
  photo,
  children,
  className,
}: {
  band?: string;
  initials?: string;
  /** A picture for the round slot (a shared avatar); it keeps its own initial when there is none, so `initials` is only the fallback for a caller with no avatar. */
  photo?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`${styles.badge} ${className ?? ''}`}>
      <div className={styles.badgeSlot} aria-hidden="true" />
      <div className={styles.badgeBand}>{band}</div>
      {photo ? (
        <div className={`${styles.badgePhoto} ${styles.badgePhotoPic}`}>{photo}</div>
      ) : (
        initials && (
          <div className={styles.badgePhoto} aria-hidden="true">
            {initials}
          </div>
        )
      )}
      {children}
      <div className={styles.badgeCode} aria-hidden="true" />
    </div>
  );
}
