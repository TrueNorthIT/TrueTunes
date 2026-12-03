import { useState, type ReactNode } from 'react';
import { Burst } from './Burst';
import styles from './primitives.module.css';

interface Props {
  /** Button text before the reveal ("Tap to find out"). */
  prompt: string;
  /** Shown flipped in after the tap. Under reduced motion this is shown straight away. */
  children: ReactNode;
  reducedMotion: boolean;
  /** Same seed, same confetti. */
  seed?: string;
}

/** A tap-to-reveal: a button that flips into its content with a burst. Reduced motion starts revealed. */
export function Reveal({ prompt, children, reducedMotion, seed }: Props) {
  const [tapped, setTapped] = useState(false);
  const revealed = tapped || reducedMotion;
  if (!revealed) {
    return (
      <button type="button" className={styles.revealButton} onClick={() => setTapped(true)}>
        {prompt}
      </button>
    );
  }
  return (
    <div className={`${styles.revealed} ${tapped ? styles.flip : ''}`}>
      {children}
      <Burst fire={tapped} seed={seed} />
    </div>
  );
}
