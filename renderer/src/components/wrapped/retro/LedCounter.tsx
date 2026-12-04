import { Fragment, memo, type CSSProperties } from 'react';
import { useCountUp } from '../primitives/useCountUp';
import { formatCount } from '../primitives/format';
import { COMMA_PATH, COMMA_VIEWBOX, DIGIT_VIEWBOX, SEGMENTS, SEGMENT_PATHS, digitSegments } from './sevenSegment';
import styles from './retro.module.css';

/** One digit cell: the unlit ghost and, when `digit` is set, its lit segments. Memoised, so a count-up redraws only the cells whose digit changed. */
const LedDigit = memo(function LedDigit({ digit }: { digit: string | null }) {
  return (
    <svg className={styles.ledCell} viewBox={`0 0 ${DIGIT_VIEWBOX.width} ${DIGIT_VIEWBOX.height}`} focusable="false">
      <g transform="translate(0.84 0) skewX(-6)">
        <g className={styles.ledGhost}>
          {SEGMENTS.map((seg) => (
            <path key={seg} d={SEGMENT_PATHS[seg]} />
          ))}
        </g>
        {digit !== null && (
          <g className={styles.ledLit}>
            {digitSegments(digit).map((seg) => (
              <path key={seg} d={SEGMENT_PATHS[seg]} />
            ))}
          </g>
        )}
      </g>
    </svg>
  );
});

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
  // One fixed-width cell per digit of the final number, right-aligned: the unlit ghost and the lit digit are drawn from the same seven segments in one box, and each
  // thousands comma gets a narrow cell of its own between digits, so nothing shifts while the count climbs.
  const cells = String(Math.max(0, Math.round(value))).length;
  const lit = String(Math.max(0, Math.round(shown)));
  // Width of the whole run in em: 0.7em a digit cell (with its margin), 0.3em a comma, plus a little air.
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
                <LedDigit digit={isLit ? lit[i - offset] : null} />
                {comma && (
                  <svg
                    className={styles.ledSep}
                    viewBox={`0 0 ${COMMA_VIEWBOX.width} ${COMMA_VIEWBOX.height}`}
                    focusable="false"
                  >
                    <path className={isLit ? styles.ledLit : styles.ledGhost} d={COMMA_PATH} />
                  </svg>
                )}
              </Fragment>
            );
          })}
        </div>
      </div>
      <span className={styles.srOnly}>{formatCount(value)}</span>
    </div>
  );
}
