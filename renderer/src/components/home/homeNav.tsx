import { createContext, useContext } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  resolveAlbumParams,
  resolveArtistParams,
  isArtist,
  getName,
  albumItem,
  artistItem,
  trackPayload,
} from '../../lib/itemHelpers';
import { primaryArtistName, statsTrackToItem } from '../../lib/homeData';
import { useOpenItem } from '../../hooks/useOpenItem';
import { useResolveAndOpen } from '../../hooks/useResolveAndOpen';
import { albumQueryOptions } from '../../hooks/useAlbumBrowse';
import { artistQueryOptions } from '../../hooks/useArtistBrowse';
import { useTrackContextMenu } from '../common/ContextMenu';
import { ArtistLinks as SharedArtistLinks } from '../common/TrackLinks';
import type { SonosItem } from '../../types/sonos';

/** Everything Home needs to make a track navigable: album, artist, a queueable item, a context menu. */
export interface NavTrack {
  title: string;
  artist: string;
  album?: string | null;
  albumId?: string | null;
  artistId?: string | null;
  serviceId?: string | null;
  accountId?: string | null;
  imageUrl?: string | null;
  uri?: string | null;
  item: SonosItem | null;
}

export interface Nav {
  openAlbum: (t: NavTrack) => void;
  openArtist: (name: string, t: NavTrack, isFirst: boolean) => void;
  openAlbumItem: (item: SonosItem) => void;
  openArtistItem: (item: SonosItem) => void;
  prefetch: (t: NavTrack) => void;
  prefetchItem: (item: SonosItem) => void;
  menu: (t: NavTrack, e: React.MouseEvent) => void;
}

const noop = () => {};
export const NavContext = createContext<Nav>({
  openAlbum: noop,
  openArtist: noop,
  openAlbumItem: noop,
  openArtistItem: noop,
  prefetch: noop,
  prefetchItem: noop,
  menu: noop,
});

/** StatsTrack and RecentTrack share every field Home needs. */
export function navTrackFrom(t: Omit<StatsTrack, 'count'> & { count?: number }): NavTrack {
  return {
    title: t.trackName,
    artist: t.artist,
    album: t.album,
    albumId: t.albumId,
    artistId: t.artistId,
    serviceId: t.serviceId,
    accountId: t.accountId,
    imageUrl: t.imageUrl,
    uri: t.uri,
    item: statsTrackToItem(t),
  };
}

/** Open an artist; one without an id is resolved by name rather than opening /artist/_. */
function openArtistWith(
  item: SonosItem,
  openItem: (i: SonosItem) => void,
  resolveAndOpen: ReturnType<typeof useResolveAndOpen>['resolveAndOpen']
) {
  const { artistId, serviceId, accountId } = resolveArtistParams(item);
  if (artistId) openItem(item);
  else void resolveAndOpen(getName(item), 'artist', { serviceId, accountId });
}

/** Each credited name is its own link; only the first can use the track's artist id. */
export function ArtistLinks({ t }: { t: NavTrack }) {
  const nav = useContext(NavContext);
  return <SharedArtistLinks artist={t.artist} onOpenArtist={(name, isFirst) => nav.openArtist(name, t, isFirst)} />;
}

/**
 * Navigation shared by every track on Home: album on the title or art, artist on the name,
 * the app's track context menu on right-click, and a prefetch on hover so the click is instant.
 * HomePanel provides it through NavContext.
 */
export function useHomeNav(): Nav {
  const queryClient = useQueryClient();
  const openItem = useOpenItem();
  const { resolveAndOpen } = useResolveAndOpen();
  const { showTrackMenu } = useTrackContextMenu();

  const albumItemFor = (t: NavTrack): SonosItem | null =>
    t.albumId
      ? albumItem(t.album ?? t.title, {
          objectId: t.albumId,
          serviceId: t.serviceId ?? '',
          accountId: t.accountId ?? '',
        })
      : null;
  const prefetchAlbumItem = (item: SonosItem) => {
    const p = resolveAlbumParams(item);
    if (p.albumId && p.serviceId && p.accountId)
      void queryClient.prefetchQuery(albumQueryOptions(p.albumId, p.serviceId, p.accountId, p.defaults));
  };
  const prefetchArtistItem = (item: SonosItem) => {
    const p = resolveArtistParams(item);
    if (p.artistId && p.serviceId && p.accountId)
      void queryClient.prefetchQuery(artistQueryOptions(p.artistId, p.serviceId, p.accountId, undefined));
  };
  return {
    openAlbum: (t) => {
      const item = albumItemFor(t);
      if (item) openItem(item);
      else
        void resolveAndOpen(t.album || t.title, 'album', {
          artist: primaryArtistName(t.artist),
          serviceId: t.serviceId ?? undefined,
          accountId: t.accountId ?? undefined,
        });
    },
    openArtist: (name, t, isFirst) =>
      openArtistWith(
        artistItem(
          name,
          {
            objectId: isFirst ? (t.artistId ?? undefined) : undefined,
            serviceId: t.serviceId ?? undefined,
            accountId: t.accountId ?? undefined,
          },
          { title: name }
        ),
        openItem,
        resolveAndOpen
      ),
    openAlbumItem: (item) => {
      if (resolveAlbumParams(item).albumId) openItem(item);
      else void resolveAndOpen(getName(item), 'album', { artist: String(item.artist ?? '') || undefined });
    },
    openArtistItem: (item) => openArtistWith(item, openItem, resolveAndOpen),
    prefetch: (t) => {
      const item = albumItemFor(t);
      if (item) prefetchAlbumItem(item);
      if (t.artistId && t.serviceId && t.accountId)
        void queryClient.prefetchQuery(artistQueryOptions(t.artistId, t.serviceId, t.accountId, undefined));
    },
    prefetchItem: (item) => (isArtist(item) ? prefetchArtistItem(item) : prefetchAlbumItem(item)),
    menu: (t, e) => {
      if (!t.uri) return;
      showTrackMenu(
        {
          track: trackPayload({
            uri: t.uri,
            trackName: t.title,
            artist: t.artist,
            albumName: t.album,
            imageUrl: t.imageUrl,
            serviceId: t.serviceId,
            accountId: t.accountId,
          }),
          sonosItem: t.item ?? undefined,
        },
        e
      );
    },
  };
}
