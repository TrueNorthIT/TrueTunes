import { useEffect, useMemo, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { statsTrackToItem } from '../../lib/homeData';
import { withArtworkSize } from '../../lib/artworkUrl';
import { useDjSet } from '../../hooks/useDjSet';
import { useDjDiscoveries } from '../../hooks/useDjDiscoveries';
import { useDisplayName } from '../../hooks/useDisplayName';
import { useImage } from '../../hooks/useImage';
import { useDominantColor } from '../../hooks/useDominantColor';
import { useQueueActions } from '../../hooks/useQueueActions';
import { artistImageQueryOptions } from '../../hooks/useArtistBrowse';
import type { NormalizedQueueItem } from '../../types/provider';
import type { NavTrack } from './homeNav';

/** The Picks data: the same engine as Discover, shaped into a lead, two featured and two lists. */
export function usePicks(isAuthed: boolean, inOffice: string[], queueItems: NormalizedQueueItem[]) {
  const { addToQueue: onAddToQueue } = useQueueActions();
  const displayName = useDisplayName();

  const djOpts = useMemo(() => ({ users: inOffice, limit: 25 }), [inOffice]);
  const { data: djSet, isLoading: djLoading } = useDjSet(djOpts, isAuthed);
  // Don't pick what's already queued (unattributed DJ picks never reach the heard list).
  const queued = useMemo(() => queueItems.map((q) => ({ title: q.track.title, artist: q.track.artist })), [queueItems]);
  const { discoveries, isLoading: discoveriesLoading } = useDjDiscoveries(djSet?.artists, isAuthed, { queued });
  const actByName = new Map((djSet?.artists ?? []).map((a) => [a.artist, a]));
  const discoveryPicks = discoveries.slice(0, 8).map((d) => {
    const act = actByName.get(d.artist);
    return {
      key: d.track.id.objectId,
      because: d.because,
      why: {
        because: d.because,
        fans: d.fans,
        artist: d.artist,
        viewer: displayName,
        trackName: d.track.title,
        kind: 'unheard' as const,
      },
      item: d.track.raw,
      act,
      t: {
        title: d.track.title,
        artist: d.artist,
        album: d.track.albumName,
        albumId: d.track.albumId,
        artistId: act?.artistId,
        serviceId: d.track.id.serviceId,
        accountId: d.track.id.accountId,
        imageUrl: d.track.artUrl,
        uri: d.track.id.objectId,
        item: d.track.raw,
      } as NavTrack,
    };
  });
  // Nothing new to suggest: fall back to what the office already plays.
  const picks = discoveryPicks.length
    ? discoveryPicks
    : (djSet?.tracks ?? []).slice(0, 8).flatMap((t) => {
        const item = statsTrackToItem(t);
        if (!item) return [];
        const act = actByName.get(t.artist);
        return [
          {
            key: t.uri,
            because: t.because,
            why: {
              because: t.because,
              fans: t.fans,
              trackFans: t.trackFans,
              artist: t.artist,
              viewer: displayName,
              trackName: t.trackName,
              kind: 'played' as const,
            },
            item,
            act,
            t: {
              title: t.trackName,
              artist: t.artist,
              albumId: t.albumId,
              artistId: act?.artistId,
              serviceId: t.serviceId,
              accountId: t.accountId,
              imageUrl: t.imageUrl,
              uri: t.uri,
              item,
            } as NavTrack,
          },
        ];
      });
  const picksBusy = djLoading || discoveriesLoading;
  // The artist's photo carries the featured cards. The hero is chosen once, when the picks have
  // settled (or after 1.5s), and is kept until it leaves the picks. A photo that arrives later
  // fades in on its card; nothing is reordered under the viewer.
  const photoQueries = useQueries({
    queries: picks.slice(0, 8).map((p) => artistImageQueryOptions(p.act?.artistId, p.act?.serviceId, p.act?.accountId)),
  });
  const withPhoto = picks.map((p, i) => ({ ...p, photo: photoQueries[i]?.data ?? null }));
  const picksSig = picks.map((p) => p.key).join('|');
  // Settled = every pick that can have a photo has finished looking (a query that has not started yet is still pending).
  const photosSettled = picks.every(
    (p, i) => !(p.act?.artistId && p.act.serviceId && p.act.accountId) || !photoQueries[i]?.isPending
  );
  const [capped, setCapped] = useState('');
  useEffect(() => {
    if (!picksSig) return;
    const id = setTimeout(() => setCapped(picksSig), 1500);
    return () => clearTimeout(id);
  }, [picksSig]);
  const [heroKey, setHeroKey] = useState<string | null>(null);
  const heroPresent = heroKey !== null && picks.some((p) => p.key === heroKey);
  if (picks.length && !heroPresent && (photosSettled || capped === picksSig)) {
    setHeroKey((withPhoto.find((p) => p.photo) ?? withPhoto[0]).key ?? '');
  }
  const heroIdx = heroPresent ? withPhoto.findIndex((p) => p.key === heroKey) : -1;
  const ordered = heroIdx >= 0 ? [withPhoto[heroIdx], ...withPhoto.filter((_, i) => i !== heroIdx)] : [];
  const lead = ordered[0];
  const featured = ordered.slice(1, 3);
  const listed = ordered.slice(3);
  const listA = listed.slice(0, Math.ceil(listed.length / 2));
  const listB = listed.slice(listA.length);
  // A soft wash of the hero's dominant colour behind the Picks card.
  const heroSrc = lead?.photo ?? lead?.t.imageUrl;
  const heroArt = useImage(heroSrc ? withArtworkSize(heroSrc, 1200) : null);
  const wash = useDominantColor(heroArt);
  const addPick = (p: (typeof picks)[number]) => () => void onAddToQueue(p.item, -1, { attribute: false });
  return { picks, picksBusy, lead, featured, listA, listB, wash, addPick };
}

export type Pick = ReturnType<typeof usePicks>['picks'][number];
