import { useEffect, useState, type ReactNode } from 'react';
import styles from './retro.module.css';

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const STEP_MS = 70;
const MAX_CHARS = 14;

/** Per-character flips that settle left to right. Reduced motion or inactive: the text at once. */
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
  const [tick, setTick] = useState(0);
  const chars = [...text.toUpperCase()];
  const done = Math.min(chars.length, MAX_CHARS) + 5;

  useEffect(() => {
    if (!animate) return;
    const id = window.setInterval(() => setTick((t) => (t >= done ? t : t + 1)), STEP_MS);
    return () => window.clearInterval(id);
  }, [animate, done]);

  const settled = !animate || tick >= done;
  const shown = chars.map((ch, i) => {
    if (ch === ' ' || settled || tick >= 4 + Math.min(i, MAX_CHARS)) return ch;
    return CHARS[(ch.charCodeAt(0) + tick * 7 + i * 3) % CHARS.length];
  });

  return (
    <span className={`${styles.flap} ${size === 'lg' ? styles.flapLg : ''} ${className ?? ''}`}>
      <span className={styles.srOnly}>{label ?? text}</span>
      <span aria-hidden="true" className={styles.flapRun}>
        {shown.map((ch, i) =>
          ch === ' ' ? (
            <span key={i} className={styles.flapGap} />
          ) : (
            <span key={i} className={`${styles.flapChar} ${!settled ? styles.flapTick : ''}`}>
              {ch}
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
