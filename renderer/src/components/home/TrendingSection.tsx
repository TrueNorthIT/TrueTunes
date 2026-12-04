import { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueueActions } from '../../hooks/useQueueActions';
import type { SonosItem } from '../../types/sonos';
import { ChartHead, ChartRow } from '../common/ChartRow';
import { SectionCard, SeeAll } from '../common/SectionCard';
import { ArtistLinks, NavContext, navTrackFrom, type NavTrack } from './homeNav';
import styles from './TrendingSection.module.css';

function TrendRow({ rank, t, count, onAdd }: { rank: number; t: NavTrack; count: number; onAdd?: () => void }) {
  const nav = useContext(NavContext);
  return (
    <ChartRow
      rank={rank}
      title={t.title}
      artists={<ArtistLinks t={t} />}
      imageUrl={t.imageUrl}
      count={count}
      onOpen={() => nav.openAlbum(t)}
      onAdd={onAdd}
      onContextMenu={(e) => nav.menu(t, e)}
      onMouseEnter={() => nav.prefetch(t)}
    />
  );
}

/** A chart of the week's top tracks, at most two per artist (the caller caps them). */
export function TrendingSection({ trending }: { trending: StatsTrack[] }) {
  const navigate = useNavigate();
  const { addToQueue: onAddToQueue } = useQueueActions();
  return (
    <SectionCard
      expressive
      className={styles.section}
      title="Trending in the office · this week"
      actions={<SeeAll onClick={() => void navigate('/leaderboard')} />}
    >
      <ChartHead />
      <ol className={styles.list}>
        {trending.map((t, i) => {
          const nt = navTrackFrom(t);
          return (
            <TrendRow
              key={`${t.uri ?? t.trackName}-${i}`}
              rank={i + 1}
              t={nt}
              count={t.count}
              onAdd={nt.item ? () => void onAddToQueue(nt.item as SonosItem) : undefined}
            />
          );
        })}
      </ol>
    </SectionCard>
  );
}
