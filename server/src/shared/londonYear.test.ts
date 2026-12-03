import test from 'node:test';
import assert from 'node:assert/strict';
import { londonYearBounds, londonYearOf, parseWrappedYear } from './londonYear';

test('year bounds start at London midnight on 1 January (GMT, so equal to UTC)', () => {
  const { startMs, endMs } = londonYearBounds(2026);
  assert.equal(startMs, Date.parse('2026-01-01T00:00:00Z'));
  assert.equal(endMs, Date.parse('2027-01-01T00:00:00Z'));
  assert.equal(londonYearOf(startMs), 2026);
  assert.equal(londonYearOf(startMs - 1), 2025);
  assert.equal(londonYearOf(endMs - 1), 2026);
  assert.equal(londonYearOf(endMs), 2027);
});

test('summer time does not move the year edges', () => {
  // BST (UTC+1) applies mid-year only; instants near it still resolve to the same London year.
  assert.equal(londonYearOf(Date.parse('2026-06-30T23:30:00Z')), 2026);
  assert.equal(londonYearOf(Date.parse('2026-12-31T23:59:59Z')), 2026);
  assert.equal(londonYearOf(Date.parse('2026-03-29T00:59:59Z')), 2026); // just before the clocks go forward
  assert.equal(londonYearOf(Date.parse('2026-10-25T01:00:00Z')), 2026); // just after they go back
});

test('consecutive years tile with no gap and handle a leap year', () => {
  assert.equal(londonYearBounds(2027).startMs, londonYearBounds(2026).endMs);
  const leap = londonYearBounds(2028);
  assert.equal((leap.endMs - leap.startMs) / 86_400_000, 366);
});

test('parseWrappedYear defaults to the current London year', () => {
  const now = Date.parse('2026-12-03T10:00:00Z');
  assert.equal(parseWrappedYear(null, now), 2026);
  assert.equal(parseWrappedYear('', now), 2026);
  assert.equal(parseWrappedYear(null, Date.parse('2027-01-01T00:30:00Z')), 2027);
});

test('parseWrappedYear accepts 2026 up to next year and rejects the rest', () => {
  const now = Date.parse('2026-12-03T10:00:00Z');
  assert.equal(parseWrappedYear('2026', now), 2026);
  assert.equal(parseWrappedYear('2027', now), 2027);
  for (const bad of ['2025', '2028', 'abc', '20.26', '2026.5', '-2026', ' 2026', '2026 ', '02026', '1e3', '0x7EA']) {
    assert.equal(parseWrappedYear(bad, now), null, bad);
  }
});
