import { describe, it, expect } from 'vitest';
import { SEGMENTS, SEGMENT_PATHS, digitSegments } from '../retro/sevenSegment';

describe('digitSegments', () => {
  const expected: Record<string, string> = {
    '0': 'abcdef',
    '1': 'bc',
    '2': 'abdeg',
    '3': 'abcdg',
    '4': 'bcfg',
    '5': 'acdfg',
    '6': 'acdefg',
    '7': 'abc',
    '8': 'abcdefg',
    '9': 'abcdfg',
  };
  it.each(Object.entries(expected))('digit %s lights %s', (digit, segs) => {
    expect([...digitSegments(digit)].sort().join('')).toBe(segs);
  });
  it('lights nothing for a non-digit', () => {
    expect(digitSegments(',')).toEqual([]);
  });
  it('has a path for every segment', () => {
    for (const s of SEGMENTS) expect(SEGMENT_PATHS[s]).toMatch(/^M/);
  });
});
