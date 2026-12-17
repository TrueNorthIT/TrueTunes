import styles from './file.module.css';

/** The filing-cabinet room behind the personal section: calm drawer seams on a grey-green wall. Decorative. */
export function CabinetBackdrop({ className }: { className?: string }) {
  return <div className={`${styles.cabinet} ${className ?? ''}`} aria-hidden="true" />;
}
