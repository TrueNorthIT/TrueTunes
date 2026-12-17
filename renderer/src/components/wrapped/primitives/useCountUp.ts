import { useEffect, useState } from 'react';

/** The number to show now: counts up from 0 once `active`; reduced motion (or not active) gives the final value at once. */
export function useCountUp(value: number, active: boolean, reducedMotion: boolean, durationMs = 1100) {
  const [shown, setShown] = useState(reducedMotion || !active ? value : 0);

  /* eslint-disable react-hooks/set-state-in-effect -- an animation clock: the frame callback and the jump to the end state both set state */
  useEffect(() => {
    if (reducedMotion || !active) {
      setShown(value);
      return;
    }
    let raf = 0;
    const start = performance.now();
    let last = -1;
    const tick = (now: number) => {
      // A frame's timestamp can be a little earlier than `start` (it is the frame's start, not now), so clamp below too:
      // a negative t eases to a negative count ("-2 queues") on the first frame.
      const t = Math.min(1, Math.max(0, (now - start) / durationMs));
      const next = Math.round(value * (1 - Math.pow(1 - t, 3)));
      if (next !== last) {
        last = next; // only a changed integer re-renders
        setShown(next);
      }
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    setShown(0);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, active, reducedMotion, durationMs]);
  /* eslint-enable react-hooks/set-state-in-effect */
  return shown;
}
