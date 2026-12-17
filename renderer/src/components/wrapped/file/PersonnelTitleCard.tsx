import { PersonAvatar } from '../primitives/PersonAvatar';
import { FILE_DEPARTMENT } from './fileCopy';
import { DrawerScene, Folder } from './Folder';
import styles from './titleCard.module.css';

/** The "Your 2026" card: the person's folder slides out of the filing-cabinet drawer. Name big, one line of status, the period. */
export function PersonnelTitleCard({
  name,
  year,
  period,
  active,
  reducedMotion,
}: {
  name: string;
  year: number;
  period?: string | null;
  active: boolean;
  reducedMotion: boolean;
}) {
  return (
    <div className={styles.wrap}>
      <DrawerScene label="Personnel · A–Z" rise={active && !reducedMotion}>
        <Folder tab={`Your ${year}`} decor={['clip', 'ring']}>
          <div className={styles.who}>
            <PersonAvatar name={name} className={styles.avatar} />
            <h2 className={styles.name}>{name}</h2>
          </div>
          <p className={styles.dept}>{FILE_DEPARTMENT}</p>
          {period && <p className={styles.period}>{period}</p>}
        </Folder>
      </DrawerScene>
    </div>
  );
}
