// Pure text helpers for the canvas export, written against a `measure` function so they test without a canvas.

export type Measure = (text: string) => number;

const ELLIPSIS = '…';

/** The text cut to fit `maxWidth` with a trailing ellipsis, or unchanged when it fits. */
export function fitLine(measure: Measure, text: string, maxWidth: number): string {
  const t = text.trim();
  if (measure(t) <= maxWidth) return t;
  let lo = 0;
  let hi = t.length;
  // Longest prefix whose "prefix…" still fits (measure is monotonic in length).
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (measure(t.slice(0, mid).trimEnd() + ELLIPSIS) <= maxWidth) lo = mid;
    else hi = mid - 1;
  }
  return lo === 0 ? ELLIPSIS : t.slice(0, lo).trimEnd() + ELLIPSIS;
}

/** Greedy word wrap into at most `maxLines` lines; the last line is ellipsised if text remains. */
export function wrapLines(measure: Measure, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (let i = 0; i < words.length; i++) {
    const next = current ? `${current} ${words[i]}` : words[i];
    if (measure(next) <= maxWidth || !current) {
      current = next;
      continue;
    }
    if (lines.length === maxLines - 1) {
      // Out of lines: fold the rest into this one and cut it.
      return [...lines, fitLine(measure, [current, ...words.slice(i)].join(' '), maxWidth)];
    }
    lines.push(current);
    current = words[i];
  }
  if (current) lines.push(fitLine(measure, current, maxWidth));
  return lines;
}

/** Initials for the art placeholder: first letter of up to two words, upper case. */
export function initials(text: string): string {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => Array.from(w)[0]?.toUpperCase() ?? '')
    .join('');
}
