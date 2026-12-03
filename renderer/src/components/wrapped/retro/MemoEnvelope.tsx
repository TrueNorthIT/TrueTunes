import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Stamp } from './Notes';
import styles from './retro.module.css';

/** A sealed internal-mail envelope. Tap (or Enter) opens it: the flap lifts, the memo rises, the stamp bangs down.
 *  Reduced motion starts with the memo already out and no stamp animation. */
export function MemoEnvelope({
  prompt = 'Open internal mail',
  addressee = 'To: you',
  header = 'Internal memo',
  meta,
  stamp = 'HR approved',
  reducedMotion,
  active = true,
  autoOpenMs,
  children,
}: {
  prompt?: string;
  addressee?: string;
  header?: string;
  meta?: ReactNode;
  stamp?: string;
  reducedMotion: boolean;
  active?: boolean;
  /** Open by itself after this many ms while active (no focus move). Ignored under reduced motion, which starts open. */
  autoOpenMs?: number;
  children: ReactNode;
}) {
  const [tapped, setTapped] = useState(false);
  const [auto, setAuto] = useState(false);
  const open = tapped || auto || reducedMotion;
  const memoRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (tapped) memoRef.current?.focus({ preventScroll: true });
  }, [tapped]);

  useEffect(() => {
    if (!active || reducedMotion || autoOpenMs === undefined) return;
    const id = window.setTimeout(() => setAuto(true), autoOpenMs);
    return () => window.clearTimeout(id);
  }, [active, reducedMotion, autoOpenMs]);
  const played = tapped || auto;

  return (
    <div className={styles.envelopeWrap}>
      {!reducedMotion && (
        <button
          type="button"
          className={`${styles.envelope} ${open ? styles.envelopeOpen : styles.envelopeWobble}`}
          onClick={() => setTapped(true)}
          disabled={open}
          aria-hidden={open}
          tabIndex={open ? -1 : 0}
        >
          <span className={styles.envelopeBack} />
          <span className={styles.envelopeFlap} />
          <span className={styles.envelopeFront} />
          <span className={styles.seal} aria-hidden="true">
            CONFI-
            <br />
            DENTIAL
          </span>
          <span className={styles.addressee} aria-hidden="true">
            {addressee}
          </span>
          <span className={styles.srOnly}>{prompt}</span>
        </button>
      )}
      {open && (
        <div ref={memoRef} tabIndex={-1} className={`${styles.memo} ${played ? styles.memoIn : ''}`}>
          <p className={styles.memoHead}>{header}</p>
          {meta && <p className={styles.memoMeta}>{meta}</p>}
          {children}
          <Stamp className={styles.memoStamp} animate={played} style={played ? { animationDelay: '0.75s' } : undefined}>
            {stamp}
          </Stamp>
        </div>
      )}
    </div>
  );
}
