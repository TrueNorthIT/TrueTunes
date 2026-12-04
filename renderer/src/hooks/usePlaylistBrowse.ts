import { queryOptions, useQuery } from '@tanstack/react-query';
import { api } from '../lib/sonosApi';
import { decodeDefaults } from '../lib/itemHelpers';
import type { AlbumTrack } from './useAlbumBrowse';
import type { PlaylistResponse } from '../types/PlaylistResponse';
import { STALE, GC_HOUR } from '../lib/queryDefaults';
import { collectTrackPages, TRACK_PAGE_SIZE } from '../lib/pagedTracks';

function cleanArtistId(id: string): string {
  return id.replace(/^srn:content:audio:artist:/, '').replace(/#.*$/, '');
}

function parseDuration(d: string | number | undefined): number {
  if (!d) return 0;
  if (typeof d === 'number') return d;
  // ISO 8601: PT3M26S
  const m = String(d).match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (m) return Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0);
  return Number(d) || 0;
}

export function parsePlaylistTracks(data: unknown): AlbumTrack[] {
  const d = data as PlaylistResponse;
  const rawTracks = d.tracks?.items ?? [];

  return rawTracks.map((t, idx) => ({
    title: t.title ?? '',
    ordinal: idx + 1,
    durationSeconds: parseDuration(t.duration),
    artUrl: t.images?.tile1x1 ?? null,
    id: t.resource?.id ?? {},
    artists: t.artists?.map((a) => a.name) ?? [],
    artistObjects: t.artists?.filter((a) => a.id).map((a) => ({ name: a.name, objectId: cleanArtistId(a.id) })),
    albumName: (decodeDefaults(t.resource?.defaults)?.['containerName'] as string) ?? null,
    albumId: (decodeDefaults(t.resource?.defaults)?.['containerId'] as string) ?? null,
    explicit: t.isExplicit ?? false,
    raw: t as never,
  }));
}

export const playlistBrowseKeys = {
  // Distinct from playlistKeys.detail (our own PlaylistDoc), which used to share ['playlist', id].
  detail: (playlistId: string | undefined) => ['playlist-browse', playlistId] as const,
};

export function playlistQueryOptions(
  playlistId: string | undefined,
  serviceId: string | undefined,
  accountId: string | undefined,
  defaults?: string
) {
  return queryOptions({
    queryKey: playlistBrowseKeys.detail(playlistId),
    queryFn: async () => {
      const params = { serviceId, accountId, defaults, muse2: true, count: TRACK_PAGE_SIZE };
      const r = await api.browse.playlist(playlistId!, params);
      if (r.error) throw new Error(r.error);
      type Raw = NonNullable<PlaylistResponse['tracks']>['items'][number];
      const tracksOf = (data: unknown) => (data as { tracks?: { items?: Raw[]; total?: number } } | null)?.tracks;
      const first = tracksOf(r.data);
      const items = await collectTrackPages<Raw>({ items: first?.items ?? [], total: first?.total }, async (offset) => {
        const page = await api.browse.playlist(playlistId!, { ...params, offset });
        if (page.error || !page.data) return null;
        const t = tracksOf(page.data);
        return { items: t?.items ?? [], total: t?.total };
      });
      return parsePlaylistTracks({ tracks: { items } });
    },
    staleTime: STALE.forever,
    gcTime: GC_HOUR,
  });
}

export function usePlaylistBrowse(
  playlistId: string | undefined,
  serviceId: string | undefined,
  accountId: string | undefined,
  defaults?: string
) {
  return useQuery({
    ...playlistQueryOptions(playlistId, serviceId, accountId, defaults),
    enabled: !!(playlistId && serviceId && accountId),
  });
}
