import { useEffect, useState } from 'react';
import { formatCount } from './format';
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
  const [shown, setShown] = useState(reducedMotion || !active ? value : 0);

  /* eslint-disable react-hooks/set-state-in-effect -- an animation clock: the frame callback and the jump to the end state both set state */
  useEffect(() => {
    if (reducedMotion || !active) {
      setShown(value);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      setShown(Math.round(value * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    setShown(0);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, active, reducedMotion, durationMs]);
  /* eslint-enable react-hooks/set-state-in-effect */

  return (
    <span className={className}>
      <span aria-hidden="true">{formatCount(shown)}</span>
      <span className={styles.srOnly}>{formatCount(value)}</span>
    </span>
  );
}
