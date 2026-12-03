import { PillButton } from './PillButton';
import styles from './WrappedBanner.module.css';

interface Props {
  year: number;
  onOpen: () => void;
}

/** Home's December banner pointing at the year-in-review. */
export function WrappedBanner({ year, onOpen }: Props) {
  return (
    <section className={styles.banner} aria-label={`TrueTunes Wrapped ${year}`}>
      <span className={styles.text}>
        <span className={styles.label}>TrueTunes Wrapped {year}</span>
        <span className={styles.title}>
          <span aria-hidden="true">🎁 </span>Your {year} TrueTunes Wrapped is here
        </span>
      </span>
      <PillButton variant="primary" onClick={onOpen}>
        See your year
      </PillButton>
    </section>
  );
}
