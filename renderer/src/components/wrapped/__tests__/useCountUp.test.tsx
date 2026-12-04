import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useCountUp } from '../primitives/useCountUp';

describe('useCountUp', () => {
  afterEach(() => vi.restoreAllMocks());

  it('never shows a negative count when the first frame is stamped before the start', () => {
    // performance.now() when the effect starts the clock; the first frame's timestamp is 8ms earlier (a frame's
    // timestamp is when the frame began), which used to ease to a negative number.
    vi.spyOn(performance, 'now').mockReturnValue(1000);
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      frames.push(cb);
      return frames.length;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    const { result } = renderHook(() => useCountUp(574, true, false));
    act(() => frames.shift()?.(992));
    expect(result.current).toBeGreaterThanOrEqual(0);

    act(() => frames.shift()?.(1000 + 1100));
    expect(result.current).toBe(574);
  });

  it('shows the final value at once under reduced motion', () => {
    const { result } = renderHook(() => useCountUp(574, true, true));
    expect(result.current).toBe(574);
  });
});
