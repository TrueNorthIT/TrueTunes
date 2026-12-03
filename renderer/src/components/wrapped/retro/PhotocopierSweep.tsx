import styles from './retro.module.css';

/** The photocopier light bar. Change `trigger` (the card id) and it sweeps left to right once. Needs a positioned parent. */
export function PhotocopierSweep({ trigger, reducedMotion }: { trigger: string; reducedMotion: boolean }) {
  if (reducedMotion) return null;
  return <div key={trigger} className={`${styles.sweep} ${styles.sweepGo}`} aria-hidden="true" />;
}
