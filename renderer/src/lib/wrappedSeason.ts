// Wrapped is shown on Home through December 2026, London time.

const WRAPPED_YEAR = 2026;
const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: 'numeric' });

/** True from 1 Dec 00:00 to 31 Dec 23:59:59 London time of the Wrapped year. */
export function isWrappedSeason(now: Date | number = new Date()): boolean {
  const p = parts.formatToParts(now);
  const get = (t: string) => Number(p.find((x) => x.type === t)?.value);
  return get('year') === WRAPPED_YEAR && get('month') === 12;
}
