/** Tilt for the i-th note on a three-wide Post-it wall: each row leans in from the left, straightens, and leans in from the right, so the wall looks mirrored. Every other row is flipped. */
const WALL_TILTS = [-2.2, 0.8, 2.2];
export function wallTilt(i: number): number {
  const t = WALL_TILTS[i % 3];
  return Math.floor(i / 3) % 2 ? -t : t;
}
