import { useMemo } from 'react';
import { isContainer, isPodcast, getItemArt, browseSub, getName } from '../lib/itemHelpers';
import { capPerArtist, dedupeArtists, jumpBackIn } from '../lib/homeData';
import { browseYtmItem, fetchYtmRootItems } from '../lib/ytmSections';
import { useRecentlyPlayed } from '../hooks/useRecentlyPlayed';
import { useUsers } from '../hooks/useUsers';
import { useStats } from '../hooks/useStats';
import { useOfficePresence } from '../hooks/useOfficePresence';
import { useDisplayName } from '../hooks/useDisplayName';
import type { PlaybackState } from '../hooks/usePlayback';
import type { NormalizedQueueItem } from '../types/provider';
import type { SonosItem } from '../types/sonos';
import { ForYouSection } from './home/ForYouSection';
import { HomeHeader } from './home/HomeHeader';
import { NavContext, useHomeNav } from './home/homeNav';
import { JumpBackInSection } from './home/JumpBackInSection';
import { NowPlayingBand } from './home/NowPlayingBand';
import { PeopleSection } from './home/PeopleSection';
import { PicksSection } from './home/PicksSection';
import { TrendingSection } from './home/TrendingSection';
import styles from './home/HomePanel.module.css';

interface Props {
  isAuthed: boolean;
  ytm: YtmSections | undefined;
  ytmLoading: boolean;
  /** Live playback and queue, for the Now playing band. Without a current track the band is hidden. */
  playback?: PlaybackState;
  /** The live queue, so Queue all can be undone. */
  queueItems?: NormalizedQueueItem[];
}

export interface YtmSections {
  forYou: SonosItem[];
  newReleases: SonosItem[];
  charts: SonosItem[];
}

export async function fetchYtmSections(): Promise<YtmSections> {
  const rootItems = await fetchYtmRootItems();
  if (!rootItems) return { forYou: [], newReleases: [], charts: [] };

  const find = (title: string) => rootItems.find((i) => (i.title ?? i.name) === title);
  const homeItem = find('Home');
  const supermixItem = find('My Supermix');

  // Podcasts are filtered from the Home, New releases and Charts shelves only
  // (search, artist pages and the queue still show them).
  const withoutPodcasts = (items: SonosItem[]) => items.filter((i) => !isPodcast(i));

  const homeItems = withoutPodcasts(await browseYtmItem(homeItem)).filter(
    (i) => !/podcast/i.test(String(i.title ?? i.name ?? ''))
  );
  const findShelf = (...titles: string[]) => {
    for (const t of titles) {
      const hit = homeItems.find((i) => (i.title ?? i.name) === t);
      if (hit) return hit;
    }
    return undefined;
  };

  // Some accounts only expose Home / Library / My Supermix at the root, with the
  // New releases and Charts shelves inside Home instead, so fall back to those.
  // A shelf is only recognisable as podcasts by what is in it, so look inside each one and drop a
  // shelf whose children are all podcasts. (A title regex missed "Popular shows".)
  const [newItems, chartItems, mixKids, shelfKids] = await Promise.all([
    browseYtmItem(find('New releases') ?? findShelf('New releases', 'Fresh new music')).then(withoutPodcasts),
    browseYtmItem(find('Charts') ?? findShelf('Top songs', 'Trending songs for you')).then(withoutPodcasts),
    browseYtmItem(supermixItem).catch(() => [] as SonosItem[]),
    Promise.all(
      homeItems.map((i) => (isContainer(i) ? browseYtmItem(i).catch(() => [] as SonosItem[]) : Promise.resolve(null)))
    ),
  ]);
  const shelves = homeItems.filter((_, i) => {
    const kids = shelfKids[i];
    return !(kids && kids.length > 0 && kids.every(isPodcast));
  });
  // The supermix has no artwork of its own that suits a tile: borrow its first track's.
  const mixArt = mixKids.map(getItemArt).find(Boolean) ?? undefined;

  return {
    forYou: supermixItem
      ? [{ ...supermixItem, images: [] as { url: string }[], imageUrl: mixArt }, ...shelves]
      : shelves,
    newReleases: newItems,
    charts: chartItems,
  };
}

export function HomePanel({ isAuthed, ytm, ytmLoading, playback, queueItems = [] }: Props) {
  const displayName = useDisplayName();
  const nav = useHomeNav();

  const { artistItems, albumItems, currentUserId } = useRecentlyPlayed();
  const { data: users = [] } = useUsers(isAuthed, true);
  const imageByUser = new Map(users.map((u) => [u.userId, u.imageUrl]));

  // Who's in. Stable primitive key: the array identity changes on every presence poll.
  const { data: presence } = useOfficePresence(isAuthed);
  const roomKey = (presence?.inOffice ?? []).join(',');
  const inOffice = useMemo(() => (roomKey ? roomKey.split(',') : []), [roomKey]);
  const solo = inOffice.length === 1 && !!displayName && inOffice[0] === displayName;

  // Trending: a chart, at most two tracks per artist
  const { data: weekStats } = useStats('week', undefined, 50);
  const trending = capPerArtist(weekStats?.topTracks ?? [], 2).slice(0, 10);

  // Jump back in
  const jump = jumpBackIn(
    albumItems.map((item) => ({ label: getName(item), sub: browseSub(item) as string | null, item })),
    dedupeArtists(artistItems.map((item) => ({ artist: getName(item), item }))).map(({ artist, item }) => ({
      label: artist,
      sub: null as string | null,
      item,
    }))
  );

  return (
    <div className={styles.panel}>
      {!isAuthed ? (
        <div className={styles.msg}>Waiting for authentication…</div>
      ) : (
        <NavContext.Provider value={nav}>
          <div className={`page-scale ${styles.page}`}>
            <HomeHeader currentUserId={currentUserId} />

            {playback?.isVisible && playback.trackName && (
              <NowPlayingBand playback={playback} imageByUser={imageByUser} />
            )}

            <PicksSection
              isAuthed={isAuthed}
              inOffice={inOffice}
              solo={solo}
              imageByUser={imageByUser}
              queueItems={queueItems}
            />

            {/* Wide: Trending beside a column of Jump back in over For you, then People across. Narrow: one column in the
                original order (Trending, Jump back in, People, For you). The order lives in HomePanel.module.css. */}
            <div className={styles.split}>
              {trending.length > 0 && (
                <div className={styles.trend}>
                  <TrendingSection trending={trending} />
                </div>
              )}
              <div className={styles.side}>
                {jump.length > 0 && (
                  <div className={styles.jump}>
                    <JumpBackInSection jump={jump} />
                  </div>
                )}
                <div className={styles.forYou}>
                  <ForYouSection ytm={ytm} ytmLoading={ytmLoading} />
                </div>
              </div>
              <div className={styles.people}>
                <PeopleSection isAuthed={isAuthed} inOffice={inOffice} imageByUser={imageByUser} />
              </div>
            </div>
          </div>
        </NavContext.Provider>
      )}
    </div>
  );
}
