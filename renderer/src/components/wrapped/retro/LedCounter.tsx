import { CountUp } from '../primitives/CountUp';
import { formatCount } from '../primitives/format';
import styles from './retro.module.css';

/** A vending-machine panel: lit amber digits over unlit ghosts, counting up. */
export function LedCounter({
  value,
  label,
  active = true,
  reducedMotion,
  className,
}: {
  value: number;
  label: string;
  active?: boolean;
  reducedMotion: boolean;
  className?: string;
}) {
  return (
    <div className={`${styles.vend} ${className ?? ''}`}>
      <p className={styles.vendLabel}>{label}</p>
      <div className={styles.led}>
        <span className={styles.ledGhost} aria-hidden="true">
          {formatCount(value).replace(/\d/g, '8')}
        </span>
        <CountUp value={value} active={active} reducedMotion={reducedMotion} className={styles.ledLit} />
      </div>
    </div>
  );
}
