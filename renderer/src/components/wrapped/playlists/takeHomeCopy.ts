// Copy for the take-home playlists card. Office tone: the stationery order form.
export const TAKE_HOME_TITLE = { kicker: 'Before you clock off', heading: 'Take-home playlists' };
export const TAKE_HOME_SUB = 'Three mixtapes from the desk drawer. Sign for one, or all of them.';

export interface PlaylistCopy {
  title: string;
  /** The saved playlist's name, "Wrapped 2026 · Office Top 100". */
  saveName: (year: number) => string;
  blurb: string;
}

export const PLAYLIST_COPY: Record<string, PlaylistCopy> = {
  'office-top-100': {
    title: 'Office Top 100 of 2026',
    saveName: (y) => `Wrapped ${y} · Office Top 100`,
    blurb: 'The hundred most-queued songs, in order.',
  },
  'year-in-12': {
    title: 'The year in 12 songs',
    saveName: (y) => `Wrapped ${y} · The year in 12 songs`,
    blurb: "Each month's favourite, in order: the year, played back.",
  },
  discoveries: {
    title: 'Office discoveries',
    saveName: (y) => `Wrapped ${y} · Office discoveries`,
    blurb: 'New artists the office found this year.',
  },
};

export const titleFor = (id: string, year: number) => (PLAYLIST_COPY[id]?.title ?? id).replace('2026', String(year));
