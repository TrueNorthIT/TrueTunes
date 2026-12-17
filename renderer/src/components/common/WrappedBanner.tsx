import { useDisplayName } from '../../hooks/useDisplayName';
import { SplitFlap, Stamp } from '../wrapped/retro';
import { useReducedMotion } from '../wrapped/primitives/useReducedMotion';
import styles from './WrappedBanner.module.css';

interface Props {
  year: number;
  onOpen: () => void;
}

/** Home's December banner: a printed office memo that is the door into the year-in-review (Wrapped kit and tokens). */
export function WrappedBanner({ year, onOpen }: Props) {
  const name = useDisplayName();
  const reducedMotion = useReducedMotion();
  return (
    <section className={styles.banner} aria-label={`TrueTunes Wrapped ${year}`}>
      <SplitFlap
        className={styles.flap}
        text={`Wrapped ${year}`}
        label={`Now boarding: TrueTunes Wrapped ${year}`}
        reducedMotion={reducedMotion}
      />
      <span className={styles.memo}>
        <span className={styles.to}>MEMO · TO: {name || 'ALL STAFF'}</span>
        <span className={styles.re}>RE: Your {year} TrueTunes Wrapped is here</span>
      </span>
      <Stamp className={styles.stamp}>HR approved</Stamp>
      <button type="button" className={styles.button} onClick={onOpen}>
        See your year
      </button>
    </section>
  );
}
