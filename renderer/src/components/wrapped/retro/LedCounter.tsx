import { Fragment, type CSSProperties } from 'react';
import { useCountUp } from '../primitives/useCountUp';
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
  const shown = useCountUp(value, active, reducedMotion);
  // One fixed-width cell per digit of the final number, right-aligned: the unlit 8 and the lit digit share a cell, and each
  // thousands comma gets a narrow cell of its own between digits, so nothing shifts while the count climbs.
  const cells = String(Math.max(0, Math.round(value))).length;
  const lit = String(Math.max(0, Math.round(shown)));
  // Width of the whole run in em: 0.7em a digit, 0.3em a comma, plus a little air.
  const commas = Math.floor((cells - 1) / 3);
  const span = (cells * 0.7 + commas * 0.3 + 0.3).toFixed(2);
  const offset = cells - lit.length;
  return (
    <div className={`${styles.vend} ${className ?? ''}`}>
      <p className={styles.vendLabel}>{label}</p>
      <div className={styles.led} aria-hidden="true">
        <div className={styles.ledRun} style={{ '--span': span } as CSSProperties}>
          {Array.from({ length: cells }, (_, i) => {
            const fromRight = cells - 1 - i;
            const comma = fromRight > 0 && fromRight % 3 === 0;
            const isLit = i >= offset;
            return (
              <Fragment key={i}>
                <span className={styles.ledCell}>
                  <span className={styles.ledGhost}>8</span>
                  {isLit && <span className={styles.ledLit}>{lit[i - offset]}</span>}
                </span>
                {comma && <span className={`${styles.ledSep} ${isLit ? styles.ledLit : styles.ledGhost}`}>,</span>}
              </Fragment>
            );
          })}
        </div>
      </div>
      <span className={styles.srOnly}>{formatCount(value)}</span>
    </div>
  );
}
