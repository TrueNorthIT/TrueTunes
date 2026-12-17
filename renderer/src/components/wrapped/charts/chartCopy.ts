// Copy for the two chart cards. Short on purpose: the notes sit on a Post-it inside the chart.

/** Sub-lines under the office "queues per month" heading. */
export const QUEUES_LINES = [
  'Drawn on the flip chart nobody will wipe.',
  'Marker pen, squared paper, no questions.',
  'Plotted by someone with a spare ten minutes.',
] as const;

/** Sub-lines under the personal "your output vs the office" heading. */
export const ME_QUEUES_LINES = [
  'Your year as a share of itself, next to the office as a share of itself.',
  'Same paper, same pen, two very different diaries.',
  'Where you peaked, and whether the office noticed.',
] as const;

/** The Post-it on the peak month: two short lines each, [line 1, line 2]. Line 1 is capped by the chart at about 22 characters. */
export const PEAK_NOTES: readonly (readonly [string, string])[] = [
  ['Deadline season?', 'Nobody asked.'],
  ['Someone found', 'the aux cable.'],
  ['Peak queue.', 'Headphones optional.'],
  ['The big one.', 'Please remain seated.'],
];

export const ME_PEAK_NOTES: readonly (readonly [string, string])[] = [
  ['Your personal best.', 'We saw.'],
  ['This was you.', 'Own it.'],
  ['Peak you.', 'Noted by HR.'],
  ['Big month.', 'Sorry, not sorry.'],
];

/** Sub-lines under the artist race heading. */
export const RACE_LINES = [
  'Monthly standings, printed on the good paper.',
  'The league table nobody entered on purpose.',
  'Sports day, but for the speakers.',
] as const;
