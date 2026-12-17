import { monthName, ordinal } from '../primitives/format';

/** Rank 3 of 41 as "3rd of 41". */
export const rankLabel = (rank: number, of: number) => `${ordinal(rank)} of ${of}`;

/** "2026-03-12" as "12 March". */
export const bestDateLabel = (d: string) => `${Number(d.slice(8, 10))} ${monthName(d.slice(0, 7))}`;
