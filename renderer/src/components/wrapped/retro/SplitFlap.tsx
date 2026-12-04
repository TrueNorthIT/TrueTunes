import type { CSSProperties, ReactNode } from 'react';
import styles from './retro.module.css';

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const ROLL = 5; // glyphs a tile rolls past, the last being the right one
const MAX_CHARS = 14;

/** The glyphs a tile rolls through on its way to `ch`: a fixed pseudo-random run, so it is the same on every render. */
function strip(ch: string, i: number): string[] {
  const out: string[] = [];
  for (let k = 0; k < ROLL - 1; k++) out.push(CHARS[(ch.charCodeAt(0) + (k + 1) * 7 + i * 3) % CHARS.length]);
  out.push(ch);
  return out;
}

/** Per-character flaps that roll and settle left to right. Reduced motion or inactive: the text at once. React renders it once; CSS animates each tile. */
export function SplitFlap({
  text,
  size = 'md',
  active = true,
  reducedMotion,
  label,
  className,
}: {
  text: string;
  size?: 'md' | 'lg';
  active?: boolean;
  reducedMotion: boolean;
  /** Accessible name; defaults to the text. */
  label?: string;
  className?: string;
}) {
  const animate = active && !reducedMotion;
  const chars = [...text.toUpperCase()];

  return (
    <span className={`${styles.flap} ${size === 'lg' ? styles.flapLg : ''} ${className ?? ''}`}>
      <span className={styles.srOnly}>{label ?? text}</span>
      <span aria-hidden="true" className={styles.flapRun}>
        {chars.map((ch, i) =>
          ch === ' ' ? (
            <span key={i} className={styles.flapGap} />
          ) : (
            <span key={i} className={styles.flapChar}>
              {animate ? (
                <span className={styles.flapWin}>
                  <span
                    className={styles.flapRoll}
                    style={{ '--n': ROLL, '--k': Math.min(i, MAX_CHARS) } as CSSProperties}
                  >
                    {strip(ch, i).map((g, k) => (
                      <span key={k}>{g}</span>
                    ))}
                  </span>
                </span>
              ) : (
                ch
              )}
            </span>
          )
        )}
      </span>
    </span>
  );
}

/** The departures board: a teal header, an optional "now" line, then rows. */
export function DepartureBoard({ title, now, children }: { title: ReactNode; now?: ReactNode; children: ReactNode }) {
  return (
    <section className={styles.board}>
      <header className={styles.boardHead}>
        <h3 className={styles.boardTitle}>{title}</h3>
        {now && <p className={styles.boardNow}>{now}</p>}
      </header>
      <ol className={styles.boardRows}>{children}</ol>
    </section>
  );
}

/** One departure: rank, art (any node, e.g. ArtThumb), the title on flaps, and a meta line with an optional gate tag. */
export function BoardRow({
  rank,
  art,
  text,
  meta,
  gate,
  active = true,
  reducedMotion,
}: {
  rank: number;
  art?: ReactNode;
  text: string;
  meta?: ReactNode;
  gate?: ReactNode;
  active?: boolean;
  reducedMotion: boolean;
}) {
  return (
    <li className={styles.boardRow}>
      <span className={styles.boardRank}>{rank}</span>
      {art ? <span className={styles.boardArt}>{art}</span> : <span />}
      <span className={styles.boardText}>
        <SplitFlap
          text={text.length > 22 ? `${text.slice(0, 21)}…` : text}
          label={text}
          active={active}
          reducedMotion={reducedMotion}
        />
      </span>
      {(meta || gate) && (
        <span className={styles.boardMeta}>
          <span>{meta}</span>
          {gate && <span className={styles.gate}>{gate}</span>}
        </span>
      )}
    </li>
  );
}
