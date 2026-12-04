import { getName, getItemArt, isAlbum, isContainer, isPlaylist, isProgram, isTrack } from '../../lib/itemHelpers';
import { useOpenItem } from '../../hooks/useOpenItem';
import { useShelvesOnScreen } from '../../hooks/useShelvesOnScreen';
import { useImage } from '../../hooks/useImage';
import { useQueueActions } from '../../hooks/useQueueActions';
import { AddButton } from '../common/AddButton';
import { Artwork } from '../common/Artwork';
import { Carousel } from '../common/Carousel';
import { SectionCard } from '../common/SectionCard';
import type { YtmSections } from '../HomePanel';
import styles from './ForYouSection.module.css';

/** Square collection tile with its name over the artwork. */
function ArtTile({
  name,
  imageUrl,
  onOpen,
  onAdd,
}: {
  name: string;
  imageUrl?: string | null;
  onOpen?: () => void;
  onAdd?: () => void;
}) {
  const art = useImage(imageUrl ?? null);
  const inner = (
    <>
      <Artwork src={art} className={styles.artFill} placeholderClassName={styles.artPh} lazy />
      <span className={styles.tileName}>{name}</span>
    </>
  );
  return (
    <div className={styles.artTile}>
      {onOpen ? (
        <button type="button" className={styles.tileMain} onClick={onOpen} aria-label={name}>
          {inner}
        </button>
      ) : (
        <div className={styles.tileMain}>{inner}</div>
      )}
      {onAdd && (
        <AddButton variant="corner" className={styles.tileAdd} label={`Add ${name} to queue`} onClick={onAdd} />
      )}
    </div>
  );
}

/** The For you carousel: YouTube Music shelves and the supermix. */
export function ForYouSection({ ytm, ytmLoading }: { ytm: YtmSections | undefined; ytmLoading: boolean }) {
  const openItem = useOpenItem();
  const { addToQueue: onAddToQueue } = useQueueActions();
  const forYou = useShelvesOnScreen(ytm?.forYou);
  return (
    <SectionCard expressive className={styles.section}>
      <Carousel title="For you" gap="12px" variant="multi-browse">
        {ytmLoading
          ? Array.from({ length: 6 }).map((_, i) => <div key={i} className={styles.tileSkel} />)
          : forYou.map((item, i) => (
              <ArtTile
                key={i}
                name={getName(item)}
                imageUrl={getItemArt(item)}
                // Only a single song gets a +. My Supermix is a dynamic mix (a PLAYLIST resource, like artist
                // radio), stations would replace the shared queue, and shelves are lists: all of them open.
                onAdd={isTrack(item) ? () => void onAddToQueue(item) : undefined}
                onOpen={
                  isAlbum(item) || isPlaylist(item) || isContainer(item) || isProgram(item)
                    ? () => openItem(item)
                    : undefined
                }
              />
            ))}
      </Carousel>
    </SectionCard>
  );
}
