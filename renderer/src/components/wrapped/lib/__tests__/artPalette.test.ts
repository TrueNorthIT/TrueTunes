import { describe, expect, it, vi } from 'vitest';
import {
  blend,
  contrastRatio,
  padPalette,
  parseColour,
  pickPalette,
  readableBackdrop,
  resolveArtPalette,
  type RGB,
} from '../artPalette';

/** Flat RGBA pixels from [colour, count] pairs. */
const pixels = (...parts: [RGB, number][]): number[] =>
  parts.flatMap(([c, n]) => Array.from({ length: n }, () => [...c, 255]).flat());

const RED: RGB = [220, 40, 40];
const BLUE: RGB = [40, 80, 220];
const GREEN: RGB = [40, 200, 90];
const TEXT2: RGB = [224, 228, 252];

describe('pickPalette', () => {
  it('returns the most prominent vivid hues, best first', () => {
    const out = pickPalette(pixels([RED, 50], [BLUE, 30], [GREEN, 10]));
    expect(out).toEqual([RED, BLUE, GREEN]);
  });
  it('ignores near-black, near-white and grey pixels', () => {
    const out = pickPalette(pixels([[5, 5, 5], 100], [[250, 250, 250], 100], [[120, 120, 120], 100], [RED, 3]));
    expect(out).toEqual([RED]);
  });
  it('is empty for a grey image and for transparent pixels', () => {
    expect(pickPalette(pixels([[128, 128, 128], 50]))).toEqual([]);
    expect(pickPalette([220, 40, 40, 0, 220, 40, 40, 10])).toEqual([]);
  });
  it('is deterministic and respects the count', () => {
    const data = pixels([RED, 20], [BLUE, 20], [GREEN, 20]);
    expect(pickPalette(data, 2)).toHaveLength(2);
    expect(pickPalette(data)).toEqual(pickPalette(data));
  });
  it('averages shades of one hue into one colour', () => {
    const out = pickPalette(pixels([[220, 40, 40], 10], [[200, 30, 30], 10]));
    expect(out).toHaveLength(1);
    expect(out[0]).toEqual([210, 35, 35]);
  });
});

describe('contrast', () => {
  it('knows black on white is 21:1', () => {
    expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 0);
  });
  it('darkens a bright colour until the translucent text over it reads at 4.5:1', () => {
    for (const c of [
      [255, 255, 0],
      [255, 120, 200],
      [0, 220, 255],
      [240, 240, 240],
    ] as RGB[]) {
      const safe = readableBackdrop(c, TEXT2, 0.64);
      expect(contrastRatio(blend(TEXT2, 0.64, safe), safe)).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('leaves an already dark colour alone', () => {
    expect(readableBackdrop([30, 30, 70], TEXT2, 0.64)).toEqual([30, 30, 70]);
  });
});

describe('fallbacks', () => {
  it('parses hex, rgb() and plain triplets', () => {
    expect(parseColour('#3987e5')).toEqual([57, 135, 229]);
    expect(parseColour('#fff')).toEqual([255, 255, 255]);
    expect(parseColour('rgba(1, 2, 3, 0.5)')).toEqual([1, 2, 3]);
    expect(parseColour('150, 158, 255')).toEqual([150, 158, 255]);
    expect(parseColour('nope')).toBeNull();
  });
  it('pads a short palette to three and uses the fallback when empty', () => {
    expect(padPalette([RED], [BLUE])).toHaveLength(3);
    expect(padPalette([RED], [BLUE])[0]).toEqual(RED);
    expect(padPalette([], [BLUE, GREEN, RED])).toEqual([BLUE, GREEN, RED]);
  });
  it('uses the fallback when no art can be loaded', async () => {
    const load = vi.fn().mockResolvedValue(null);
    const out = await resolveArtPalette(['a', null, 'b'], [BLUE, GREEN, RED], load);
    expect(out.fromArt).toBe(false);
    expect(out.colours).toEqual([BLUE, GREEN, RED]);
    expect(load).toHaveBeenCalledTimes(2);
  });
  it('treats a load that throws as no art', async () => {
    const out = await resolveArtPalette(['a'], [BLUE], () => Promise.reject(new Error('x')));
    expect(out.fromArt).toBe(false);
  });
});
