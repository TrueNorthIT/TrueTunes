// The optional starting tracks of a new playlist (Wrapped's take-home playlists), checked and shaped for storage.
// Pure, so the rules are testable without Cosmos.

export interface SeedTrack {
  uri: string;
  trackName: string;
  artist: string;
  albumName?: string;
  imageUrl?: string | null;
  serviceId: string;
  accountId: string;
}

export interface StoredTrack {
  uri: string;
  trackName: string;
  artist: string;
  albumName?: string;
  imageUrl: string | null;
  serviceId: string;
  accountId: string;
  addedBy: string;
  addedAt: number;
}

export const MAX_SEED_TRACKS = 200;

/** Validates the request's `tracks` (absent means none), drops repeated uris, and stamps who added them and when. */
export function seedTracks(input: unknown, owner: string, now: number): { tracks: StoredTrack[] } | { error: string } {
  const seed = input ?? [];
  if (!Array.isArray(seed) || seed.length > MAX_SEED_TRACKS) {
    return { error: `tracks must be a list of at most ${MAX_SEED_TRACKS}` };
  }
  const valid = (t: unknown): t is SeedTrack => {
    const r = t as Partial<SeedTrack> | null;
    return !!r && typeof r.uri === 'string' && r.uri !== '' && typeof r.trackName === 'string';
  };
  if (!seed.every(valid)) return { error: 'each track needs a uri and trackName' };

  const seen = new Set<string>();
  const tracks: StoredTrack[] = [];
  for (const t of seed) {
    if (seen.has(t.uri)) continue;
    seen.add(t.uri);
    tracks.push({
      uri: t.uri,
      trackName: t.trackName,
      artist: typeof t.artist === 'string' ? t.artist : '',
      ...(typeof t.albumName === 'string' ? { albumName: t.albumName } : {}),
      imageUrl: typeof t.imageUrl === 'string' ? t.imageUrl : null,
      serviceId: typeof t.serviceId === 'string' ? t.serviceId : '',
      accountId: typeof t.accountId === 'string' ? t.accountId : '',
      addedBy: owner,
      addedAt: now,
    });
  }
  return { tracks };
}
