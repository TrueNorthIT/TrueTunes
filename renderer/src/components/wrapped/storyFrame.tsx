// Story-only helper: puts a card on the section gradient the player draws, at phone-ish width.
import type { ReactNode } from 'react';
import { CabinetBackdrop } from './file/CabinetBackdrop';
import styles from './WrappedPanel.module.css';

export function StoryFrame({ section = 'office', children }: { section?: 'office' | 'me'; children: ReactNode }) {
  return (
    <div
      className={styles.root}
      data-section={section}
      style={{ position: 'relative', width: '100%', minHeight: '44em', zIndex: 0 }}
    >
      {section === 'me' ? <CabinetBackdrop /> : <div className={styles.backdrop} aria-hidden="true" />}
      <div className={styles.stage}>
        <div className={styles.card}>{children}</div>
      </div>
    </div>
  );
}
