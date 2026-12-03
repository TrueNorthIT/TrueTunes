import { describe, it, expect } from 'vitest';
import { approxHours, durationLabel, hourLabel, periodLabel, sinceLabel } from '../primitives/format';

describe('wrapped formatters', () => {
  it('says the period honestly', () => {
    const from = Date.parse('2026-04-14T09:00:00Z');
    const to = Date.UTC(2026, 11, 1);
    expect(periodLabel(from, to)).toBe('April to November 2026');
    expect(periodLabel(Date.parse('2026-11-03T09:00:00Z'), to)).toBe('November 2026');
    expect(periodLabel(from, null)).toBe('since April');
    expect(periodLabel(null, null)).toBeNull();
  });

  it('only says "since" when the data starts after January', () => {
    expect(sinceLabel(Date.parse('2026-01-05T09:00:00Z'))).toBeNull();
    expect(sinceLabel(Date.parse('2026-04-05T09:00:00Z'))).toBe('since April');
  });

  it('formats hours, airtime and durations', () => {
    expect(hourLabel(0)).toBe('12am');
    expect(hourLabel(16)).toBe('4pm');
    expect(approxHours(212 * 3_600_000)).toEqual({ value: 212, unit: 'hours' });
    expect(approxHours(30 * 60_000)).toEqual({ value: 30, unit: 'minutes' });
    expect(durationLabel(662_000)).toBe('11 min 2 s');
  });
});
