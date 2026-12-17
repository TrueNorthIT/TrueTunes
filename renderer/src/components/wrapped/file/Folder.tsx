import type { ReactNode } from 'react';
import { Decor, type DecorKind } from './Decor';
import styles from './file.module.css';

/** A manila folder: a tab on top (small) and a body for the information. */
export function Folder({
  tab,
  children,
  decor,
  className,
  bodyClassName,
}: {
  /** Tab text, kept short ("Your 2026"). */
  tab: ReactNode;
  children: ReactNode;
  decor?: DecorKind[];
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <div className={`${styles.folder} ${className ?? ''}`}>
      <div className={styles.tab}>{tab}</div>
      <div className={`${styles.folderBody} ${bodyClassName ?? ''}`}>
        {decor && <Decor kinds={decor} />}
        <div className={styles.folderContent}>{children}</div>
      </div>
    </div>
  );
}

/**
 * A drawer front with a folder sliding up out of it. Put one `Folder` inside.
 * `rise` plays the slide (pass `active && !reducedMotion`); false shows the folder already out.
 */
export function DrawerScene({
  label,
  children,
  rise = false,
}: {
  /** The holder card on the drawer, one short line ("Personnel · S"). */
  label: string;
  children: ReactNode;
  rise?: boolean;
}) {
  return (
    <div className={styles.scene}>
      <div className={`${styles.slot} ${rise ? styles.rise : ''}`}>{children}</div>
      <div className={`${styles.drawer} ${rise ? styles.pull : ''}`} aria-hidden="true">
        <span className={styles.holder}>{label}</span>
      </div>
    </div>
  );
}
