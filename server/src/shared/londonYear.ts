// Bounds of a calendar year in Europe/London time, as epoch ms: [startMs, endMs).
// 1 January is always GMT (UTC+0) in London, so midnight London on New Year's Day
// is the same instant as midnight UTC. The summer-time change never falls on a
// year boundary, so no zone database is needed here.
export function londonYearBounds(year: number): { startMs: number; endMs: number } {
  return { startMs: Date.UTC(year, 0, 1), endMs: Date.UTC(year + 1, 0, 1) };
}

/** The calendar year (London time) that the instant falls in. */
export function londonYearOf(ms: number): number {
  const y = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric' }).format(new Date(ms));
  return Number(y);
}

export const WRAPPED_FIRST_YEAR = 2026;

/** Parses the `year` query value: null/empty means the current London year; invalid gives null. */
export function parseWrappedYear(raw: string | null | undefined, nowMs: number = Date.now()): number | null {
  const current = londonYearOf(nowMs);
  if (raw === null || raw === undefined || raw === '') return current;
  if (!/^\d{4}$/.test(raw)) return null;
  const year = Number(raw);
  return year >= WRAPPED_FIRST_YEAR && year <= current + 1 ? year : null;
}
