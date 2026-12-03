import type { CSSProperties } from 'react';
import { hashSeed } from './copyUtils';
import styles from './primitives.module.css';

interface Props {
  /** Play the burst. Renders nothing while false. */
  fire: boolean;
  /** Same seed, same burst. */
  seed?: string;
  count?: number;
}

/** A confetti burst from the middle of its positioned parent. Decoration only; hidden under reduced motion by CSS. */
export function Burst({ fire, seed = 'burst', count = 24 }: Props) {
  if (!fire) return null;
  return (
    <span className={styles.burst} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const h = hashSeed(`${seed}:${i}`);
        const angle = (h % 360) * (Math.PI / 180);
        const dist = 90 + ((h >>> 9) % 140);
        const style = {
          '--dx': `${Math.round(Math.cos(angle) * dist)}px`,
          '--dy': `${Math.round(Math.sin(angle) * dist - 40)}px`,
          '--rot': `${(h >>> 5) % 720}deg`,
          '--d': `${(h >>> 13) % 180}ms`,
        } as CSSProperties;
        return <span key={i} className={`${styles.bit} ${styles[`c${i % 6}`]}`} style={style} />;
      })}
    </span>
  );
}
