import { useContext } from 'react';
import type { SonosItem } from '../../types/sonos';
import { ImageTile } from '../common/ImageTile';
import { SectionCard } from '../common/SectionCard';
import { NavContext } from './homeNav';
import styles from './JumpBackInSection.module.css';

/** Albums and artists you recently played, as a grid of tiles. */
export interface JumpItem {
  kind: 'album' | 'artist';
  item: { label: string; sub: string | null; item: SonosItem };
}

export function JumpBackInSection({ jump }: { jump: JumpItem[] }) {
  const nav = useContext(NavContext);
  return (
    <SectionCard className={styles.section} title="Jump back in">
      <div className={styles.jumpGrid}>
        {jump.map((j) => (
          <ImageTile
            key={`${j.kind}-${j.item.label}`}
            title={j.item.label}
            sub={j.item.sub}
            imageUrl={j.item.item.imageUrl}
            circular={j.kind === 'artist'}
            onHover={() => nav.prefetchItem(j.item.item)}
            onOpen={() => (j.kind === 'artist' ? nav.openArtistItem(j.item.item) : nav.openAlbumItem(j.item.item))}
          />
        ))}
      </div>
    </SectionCard>
  );
}
