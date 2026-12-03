import { formatCount } from './format';
import { useCountUp } from './useCountUp';
import styles from './primitives.module.css';

interface Props {
  value: number;
  /** Start counting when true (the card is on screen). */
  active: boolean;
  reducedMotion: boolean;
  durationMs?: number;
  className?: string;
}

/** A number that counts up from 0. Screen readers get the final value at once; reduced motion shows it with no count. */
export function CountUp({ value, active, reducedMotion, durationMs = 1100, className }: Props) {
  const shown = useCountUp(value, active, reducedMotion, durationMs);
  return (
    <span className={className}>
      <span aria-hidden="true">{formatCount(shown)}</span>
      <span className={styles.srOnly}>{formatCount(value)}</span>
    </span>
  );
}
