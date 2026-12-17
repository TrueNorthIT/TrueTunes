import { describe, it, expect } from 'vitest';
import { isWrappedSeason } from '../wrappedSeason';

const at = (iso: string) => new Date(iso);

describe('isWrappedSeason', () => {
  it('is off before December', () => {
    expect(isWrappedSeason(at('2026-10-26T12:00:00Z'))).toBe(false);
    expect(isWrappedSeason(at('2026-11-30T23:59:59Z'))).toBe(false);
  });
  it('starts at 1 Dec 00:00 London (GMT in winter)', () => {
    expect(isWrappedSeason(at('2026-11-30T23:59:59.999Z'))).toBe(false);
    expect(isWrappedSeason(at('2026-12-01T00:00:00Z'))).toBe(true);
  });
  it('is on through December', () => {
    expect(isWrappedSeason(at('2026-12-03T09:00:00Z'))).toBe(true);
    expect(isWrappedSeason(at('2026-12-25T12:00:00Z'))).toBe(true);
  });
  it('ends at 31 Dec 23:59:59 / 1 Jan 00:00 London', () => {
    expect(isWrappedSeason(at('2026-12-31T23:59:59.999Z'))).toBe(true);
    expect(isWrappedSeason(at('2027-01-01T00:00:00Z'))).toBe(false);
  });
  it('is off in other years', () => {
    expect(isWrappedSeason(at('2025-12-15T12:00:00Z'))).toBe(false);
    expect(isWrappedSeason(at('2027-12-15T12:00:00Z'))).toBe(false);
  });
  it('accepts epoch ms', () => {
    expect(isWrappedSeason(Date.parse('2026-12-10T12:00:00Z'))).toBe(true);
  });
});
