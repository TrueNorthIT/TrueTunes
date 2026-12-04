// The invented office. No real colleagues: these names belong to nobody.
import { artUrl } from './art';

/** The signed-in viewer. */
export const ME = 'Wren Calloway';

export interface Person {
  name: string;
  /** Has a photo (a generated portrait); the rest show their initial. */
  photo: boolean;
}

export const PEOPLE: Person[] = [
  { name: ME, photo: true },
  { name: 'Tamsin Okoro-Vale', photo: true },
  { name: 'Bram Heslop', photo: true },
  { name: 'Idris Quennell', photo: true },
  { name: 'Marisol Tennant', photo: true },
  { name: 'Fenwick Aldous', photo: true },
  { name: 'Odalys Brandt', photo: true },
  { name: 'Kit Marchetti-Lowe', photo: true },
  { name: 'Saoirse Vandemeer', photo: false },
  { name: 'Lazlo Pembridge', photo: false },
];

export const names = PEOPLE.map((p) => p.name);
export const photoOf = (name: string) =>
  PEOPLE.find((p) => p.name === name)?.photo ? artUrl(`portrait:${name}`) : undefined;

/** Who is in the office on the frozen Monday (the viewer first). */
export const IN_OFFICE = [ME, 'Tamsin Okoro-Vale', 'Idris Quennell', 'Marisol Tennant', 'Odalys Brandt'];
