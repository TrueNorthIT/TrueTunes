import { describe, expect, it } from 'vitest';
import {
  alignMonths,
  biggestOvertake,
  clampRank,
  hasEnoughMonths,
  initials,
  linePath,
  linearScale,
  niceAxis,
  peakIndex,
  rankRows,
  runs,
  sharesOf,
  truncate,
  wobble,
  xPositions,
} from '../chartMath';

const race = {
  months: ['2026-02', '2026-03', '2026-04', '2026-05'],
  artists: [
    { artist: 'A', imageUrl: null, ranks: [1, 2, 3, null], counts: [] },
    { artist: 'B', imageUrl: null, ranks: [4, 1, 1, 2], counts: [] },
    { artist: 'C', imageUrl: null, ranks: [null, null, 9, 1], counts: [] },
  ],
};

describe('scales and axes', () => {
  it('maps linearly and survives a flat domain', () => {
    const s = linearScale(0, 10, 100, 0);
    expect(s(0)).toBe(100);
    expect(s(10)).toBe(0);
    expect(linearScale(5, 5, 0, 10)(5)).toBe(5);
  });
  it('makes a tidy ceiling', () => {
    expect(niceAxis(37).top).toBe(40);
    expect(niceAxis(37).ticks).toEqual([0, 10, 20, 30, 40]);
    expect(niceAxis(0).top).toBeGreaterThanOrEqual(1);
    expect(niceAxis(1234).top).toBeGreaterThanOrEqual(1234);
  });
  it('positions x evenly', () => {
    expect(xPositions(3, 0, 100)).toEqual([0, 50, 100]);
    expect(xPositions(1, 0, 100)).toEqual([50]);
  });
});

describe('series shaping', () => {
  it('shares sum to 100 and cope with zero', () => {
    expect(sharesOf([1, 1, 2]).reduce((a, b) => a + b, 0)).toBeCloseTo(100);
    expect(sharesOf([0, 0])).toEqual([0, 0]);
  });
  it('finds the earliest peak', () => {
    expect(peakIndex([1, 5, 5, 2])).toBe(1);
    expect(peakIndex([])).toBe(-1);
  });
  it('needs two months', () => {
    expect(hasEnoughMonths([1])).toBe(false);
    expect(hasEnoughMonths([1, 2])).toBe(true);
    expect(hasEnoughMonths(null)).toBe(false);
  });
  it('aligns a person to the office months', () => {
    expect(
      alignMonths(
        [
          { month: '2026-02', queues: 9 },
          { month: '2026-03', queues: 9 },
        ],
        [{ month: '2026-03', queues: 4 }]
      )
    ).toEqual([0, 4]);
  });
});

describe('gaps', () => {
  it('splits a line at nulls and keeps indices', () => {
    const r = runs([1, 2, null, 3, null, null, 4, 5], xPositions(8, 0, 70), (v) => v * 10);
    expect(r.map((x) => x.map((p) => p.i))).toEqual([[0, 1], [3], [6, 7]]);
    expect(r[0][1].y).toBe(20);
  });
  it('writes a path', () => {
    expect(
      linePath([
        { x: 0, y: 1, i: 0 },
        { x: 5, y: 2.5, i: 1 },
      ])
    ).toBe('M0.0,1.0 L5.0,2.5');
  });
  it('gives nothing for an all-null artist', () => {
    expect(runs([null, null], [0, 1], (v) => v)).toEqual([]);
  });
});

describe('the race', () => {
  it('clamps deep ranks and sizes the rows', () => {
    expect(clampRank(30, 8)).toBe(8);
    expect(rankRows(race)).toBe(8);
    expect(rankRows({ months: [], artists: [] })).toBe(5);
  });
  it('finds the biggest climb, ignoring gaps, and who was passed', () => {
    const o = biggestOvertake(race);
    if (!o) throw new Error('expected an overtake');
    expect(o).toMatchObject({ artist: 'C', at: 3, from: 9, to: 1 });
    expect(o.passed).toBe('B');
  });
  it('names the March jump when it is the biggest', () => {
    const o = biggestOvertake({ ...race, artists: race.artists.slice(0, 2) });
    if (!o) throw new Error('expected an overtake');
    expect(o).toMatchObject({ artist: 'B', at: 1, from: 4, to: 1, passed: 'A' });
  });
  it('is null when nobody climbs', () => {
    const flat = { months: ['a', 'b'], artists: [{ artist: 'A', imageUrl: null, ranks: [1, 1], counts: [] }] };
    expect(biggestOvertake(flat)).toBeNull();
  });
});

describe('text helpers', () => {
  it('makes initials', () => {
    expect(initials('Fleetwood Mac')).toBe('FM');
    expect(initials('Prince')).toBe('PR');
    expect(initials('  ')).toBe('?');
    expect(initials('The Rolling Stones')).toBe('TS');
  });
  it('truncates by characters', () => {
    expect(truncate('Short', 10)).toBe('Short');
    expect(truncate('A very long artist name', 10)).toBe('A very lo…');
  });
  it('wobbles deterministically within bounds', () => {
    expect(wobble(3, 1, 2)).toBe(wobble(3, 1, 2));
    for (let i = 0; i < 50; i++) expect(Math.abs(wobble(i, 2, 1.5))).toBeLessThanOrEqual(1.5);
  });
});
