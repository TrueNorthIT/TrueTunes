import { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { picksByPerson, relativeDay, statsAlbumToItem } from '../../lib/homeData';
import { useRecentTracksByUser } from '../../hooks/useRecentTracksByUser';
import { useQueueActions } from '../../hooks/useQueueActions';
import type { SonosItem } from '../../types/sonos';
import { ImageTile } from '../common/ImageTile';
import { PersonCard } from '../common/PersonCard';
import { SectionCard } from '../common/SectionCard';
import { NavContext, navTrackFrom } from './homeNav';
import styles from './PeopleSection.module.css';

interface AlbumTileData {
  key: string;
  title: string;
  sub: string;
  when?: string;
  imageUrl?: string | null;
  open: () => void;
  hover: () => void;
  add?: () => void;
}

/** What people are queuing: each person's recent albums, or their latest tracks if they have no albums. */
export function PeopleSection({
  isAuthed,
  inOffice,
  imageByUser,
}: {
  isAuthed: boolean;
  inOffice: string[];
  imageByUser: Map<string, string | null | undefined>;
}) {
  const navigate = useNavigate();
  const nav = useContext(NavContext);
  const { addToQueue: onAddToQueue } = useQueueActions();
  const { tracksByUser, albumsByUser } = useRecentTracksByUser(inOffice.slice(0, 10), isAuthed);
  const trackPicks = new Map(
    picksByPerson(inOffice, tracksByUser, { perPerson: 3, maxPeople: 10 }).map((p) => [p.user, p.tracks])
  );
  const people = inOffice
    .flatMap((user) => {
      const albums = [...(albumsByUser.get(user) ?? [])].sort((a, b) => b.lastPlayed - a.lastPlayed);
      if (albums.length) {
        const tiles: AlbumTileData[] = albums.slice(0, 3).map((a) => {
          const item = statsAlbumToItem({ ...a, count: 0 });
          return {
            key: a.albumId ?? a.album,
            title: a.album,
            sub: a.artist,
            when: relativeDay(a.lastPlayed),
            imageUrl: a.imageUrl,
            open: () => nav.openAlbumItem(item),
            hover: () => nav.prefetchItem(item),
            add: a.albumId ? () => onAddToQueue(item) : undefined,
          };
        });
        return [{ user, noun: 'album', count: albums.length, tiles }];
      }
      const tracks = trackPicks.get(user) ?? [];
      if (!tracks.length) return [];
      const tiles: AlbumTileData[] = tracks.map((t) => {
        const nt = navTrackFrom(t);
        return {
          key: t.uri ?? `${t.trackName}|${t.artist}`,
          title: t.trackName,
          sub: t.artist,
          when: relativeDay(t.lastPlayed),
          imageUrl: t.imageUrl,
          open: () => nav.openAlbum(nt),
          hover: () => nav.prefetch(nt),
          add: nt.item ? () => void onAddToQueue(nt.item as SonosItem) : undefined,
        };
      });
      return [{ user, noun: 'track', count: tracks.length, tiles }];
    })
    .slice(0, 6);

  if (people.length === 0) return null;
  return (
    <SectionCard expressive className={styles.section} title="What people are queuing">
      <div className={styles.peopleGrid}>
        {people.map((p) => (
          <PersonCard
            key={p.user}
            expressive
            name={p.user}
            imageUrl={imageByUser.get(p.user)}
            caption={`${p.count} ${p.noun}${p.count === 1 ? '' : 's'} this week`}
            onOpen={() => void navigate(`/profile/${encodeURIComponent(p.user)}`)}
          >
            <div className={styles.albumRow}>
              {p.tiles.map((d) => (
                <ImageTile
                  key={d.key}
                  size="sm"
                  expressive
                  title={d.title}
                  sub={d.sub}
                  meta={d.when}
                  imageUrl={d.imageUrl}
                  onOpen={d.open}
                  onHover={d.hover}
                  onAdd={d.add}
                />
              ))}
            </div>
          </PersonCard>
        ))}
      </div>
    </SectionCard>
  );
}
