import type { ReactNode } from 'react';
import { useImage } from '../../hooks/useImage';
import { useDominantColor } from '../../hooks/useDominantColor';
import { UserAvatar } from './UserAvatar';
import { PersonName } from './PersonName';
import styles from './PersonCard.module.css';

interface Props {
  name: string;
  imageUrl?: string | null;
  /** Muted line under the name, e.g. "3 albums this week". */
  caption?: string;
  /** Opens their profile. */
  onOpen: () => void;
  /** Tooltip of the header button. Default "Open {name}'s profile". Its accessible name is what it shows (name, caption). */
  openLabel?: string;
  /** Small control at the header's right edge (an InfoTip); a sibling of the header button, not inside it. */
  action?: ReactNode;
  /** Whatever sits under the header: tiles, rows. */
  children?: ReactNode;
  /** M3 expressive shape: larger card corners and a header whose corners tighten on hover and press. Default off. */
  expressive?: boolean;
}

/** A person: avatar, name and a count, with their photo's dominant colour washed across the header. */
export function PersonCard({ name, imageUrl, caption, onOpen, openLabel, action, children, expressive }: Props) {
  const label = openLabel ?? `Open ${name}'s profile`;
  const art = useImage(imageUrl ?? null);
  const color = useDominantColor(art);
  const wash = color
    ? { background: `linear-gradient(100deg, rgba(${color}, 0.3), rgba(${color}, 0) 75%)` }
    : undefined;
  return (
    <div className={expressive ? `${styles.card} ${styles.expressive}` : styles.card}>
      <button type="button" className={styles.head} style={wash} onClick={onOpen} title={label}>
        <UserAvatar name={name} imageUrl={imageUrl} className={styles.avatar} />
        <span className={styles.who}>
          <PersonName name={name} className={styles.name} />
          {caption && <span className={styles.caption}>{caption}</span>}
        </span>
      </button>
      {action && <div className={styles.action}>{action}</div>}
      {children}
    </div>
  );
}
