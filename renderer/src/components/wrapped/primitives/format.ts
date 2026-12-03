// Formatters shared by the Wrapped cards. London time throughout, like the server.

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const formatCount = (n: number) => n.toLocaleString('en-GB');

/** 0=Mon..6=Sun. */
export const weekdayName = (d: number) => WEEKDAYS[d] ?? '';
/** "2026-04" -> "April". */
export const monthName = (ym: string) => MONTHS[Number(ym.slice(5, 7)) - 1] ?? ym;
/** 0..23 -> "4pm", "12am". */
export const hourLabel = (h: number) => `${h % 12 || 12}${h < 12 ? 'am' : 'pm'}`;

/** Airtime from ms, rounded; under two hours it says minutes. */
export function approxHours(ms: number): { value: number; unit: 'hours' | 'minutes' } {
  const hours = ms / 3_600_000;
  if (hours < 2) return { value: Math.max(1, Math.round(ms / 60_000)), unit: 'minutes' };
  return { value: Math.round(hours), unit: 'hours' };
}

/** 662000 -> "11 min 2 s". */
export function durationLabel(ms: number): string {
  const total = Math.round(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m ? `${m} min ${s} s` : `${s} s`;
}

/** "since April" when the data starts after January (London time), else null. */
export function sinceLabel(dataFrom: number | null): string | null {
  if (dataFrom == null) return null;
  const month = Number(
    new Intl.DateTimeFormat('en-GB', { month: 'numeric', timeZone: 'Europe/London' }).format(dataFrom)
  );
  return month > 1 ? `since ${MONTHS[month - 1]}` : null;
}

/** 0.043 -> "4%"; under half a percent -> "under 1%". */
export function percentLabel(share: number): string {
  const p = share * 100;
  return p < 0.5 ? 'under 1%' : `${Math.round(p)}%`;
}

export const ordinal = (n: number): string => {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
};

const londonMonthYear = (ms: number) => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    month: 'numeric',
    year: 'numeric',
    timeZone: 'Europe/London',
  }).formatToParts(ms);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return { month: get('month'), year: get('year') };
};

/**
 * The period the numbers cover, honestly: "April to November 2026". `dataTo` is the exclusive end (midnight at the
 * start of 1 December), so the last month counted is the one before it. Null when there is nothing to say.
 */
export function periodLabel(dataFrom: number | null, dataTo?: number | null): string | null {
  if (dataFrom == null && dataTo == null) return null;
  if (dataTo == null) return sinceLabel(dataFrom);
  const end = londonMonthYear(dataTo - 1);
  if (dataFrom == null) return `up to ${MONTHS[end.month - 1]} ${end.year}`;
  const start = londonMonthYear(dataFrom);
  if (start.year === end.year && start.month === end.month) return `${MONTHS[end.month - 1]} ${end.year}`;
  return `${MONTHS[start.month - 1]} to ${MONTHS[end.month - 1]} ${end.year}`;
}
