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
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      setShown(Math.round(value * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    setShown(0);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, active, reducedMotion, durationMs]);
  /* eslint-enable react-hooks/set-state-in-effect */
  return shown;
}
