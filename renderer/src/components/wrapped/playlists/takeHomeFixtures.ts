// Invented take-home playlists for stories and tests: rotations of the mock catalogue, art from the local SVG fixtures.
import { ACCOUNT_ID, SERVICE_ID, TRACKS } from '../../../test/fixtures/catalog';
import { artUrl } from '../../../test/fixtures/art';
import type { TakeHomePlaylist, TakeHomeTrack } from './useTakeHome';

const track = (i: number, count: number): TakeHomeTrack => {
  const t = TRACKS[i % TRACKS.length];
  return {
    uri: `${t.id}-${i}`,
    serviceId: SERVICE_ID,
    accountId: ACCOUNT_ID,
    trackName: t.title,
    artist: t.artist,
    imageUrl: artUrl(t.albumId),
    count,
  };
};

const list = (n: number, offset: number): TakeHomeTrack[] =>
  Array.from({ length: n }, (_, i) => track(offset + i, Math.max(1, n - i)));

export const TOP_100: TakeHomePlaylist = { id: 'office-top-100', tracks: list(100, 0) };
export const YEAR_IN_12: TakeHomePlaylist = { id: 'year-in-12', tracks: list(12, 5) };
export const DISCOVERIES: TakeHomePlaylist = { id: 'discoveries', tracks: list(25, 11) };
export const EMPTY_DISCOVERIES: TakeHomePlaylist = { id: 'discoveries', tracks: [] };

export const ALL_THREE = [TOP_100, YEAR_IN_12, DISCOVERIES];
