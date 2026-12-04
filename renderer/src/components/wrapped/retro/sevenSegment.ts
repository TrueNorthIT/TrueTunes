/** Seven-segment digits for the LED counter: one shared geometry, so a lit digit sits exactly on its unlit ghost. */

export type Segment = 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g';

export const SEGMENTS: readonly Segment[] = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];

/** Segments lit for each digit 0-9 (a top, b top right, c bottom right, d bottom, e bottom left, f top left, g middle). */
const LIT: Record<string, readonly Segment[]> = {
  '0': ['a', 'b', 'c', 'd', 'e', 'f'],
  '1': ['b', 'c'],
  '2': ['a', 'b', 'd', 'e', 'g'],
  '3': ['a', 'b', 'c', 'd', 'g'],
  '4': ['b', 'c', 'f', 'g'],
  '5': ['a', 'c', 'd', 'f', 'g'],
  '6': ['a', 'c', 'd', 'e', 'f', 'g'],
  '7': ['a', 'b', 'c'],
  '8': ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
  '9': ['a', 'b', 'c', 'd', 'f', 'g'],
};

export function digitSegments(digit: string): readonly Segment[] {
  return LIT[digit] ?? [];
}

/** Cell viewBox. Each segment is a slanted hexagon with pointed ends (half thickness 0.9). */
export const DIGIT_VIEWBOX = { width: 10, height: 16 } as const;

function horizontal(y: number): string {
  const [x1, x2] = [2.3, 7.7];
  return `M${x1} ${y} L${x1 + 0.9} ${y - 0.9} L${x2 - 0.9} ${y - 0.9} L${x2} ${y} L${x2 - 0.9} ${y + 0.9} L${x1 + 0.9} ${y + 0.9} Z`;
}
function vertical(x: number, y1: number, y2: number): string {
  return `M${x} ${y1} L${x + 0.9} ${y1 + 0.9} L${x + 0.9} ${y2 - 0.9} L${x} ${y2} L${x - 0.9} ${y2 - 0.9} L${x - 0.9} ${y1 + 0.9} Z`;
}

export const SEGMENT_PATHS: Record<Segment, string> = {
  a: horizontal(1.5),
  g: horizontal(8),
  d: horizontal(14.5),
  f: vertical(1.5, 2.4, 7.1),
  b: vertical(8.5, 2.4, 7.1),
  e: vertical(1.5, 8.9, 13.6),
  c: vertical(8.5, 8.9, 13.6),
};

/** The comma cell's viewBox (4.8 wide) and the dot-and-tail shape in it. */
export const COMMA_VIEWBOX = { width: 4.8, height: 16 } as const;
export const COMMA_PATH = 'M1.6 12.6 L3.6 12.6 L3.6 14.6 L2.4 16 L1.6 15.4 L2.4 14.6 L1.6 14.6 Z';
