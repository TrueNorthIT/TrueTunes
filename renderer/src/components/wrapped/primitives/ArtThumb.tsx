import { useImage } from '../../../hooks/useImage';
import { Artwork } from '../../common/Artwork';
import styles from './primitives.module.css';

interface Props {
  imageUrl: string | null | undefined;
  /** Round for artists, square for tracks and albums. */
  round?: boolean;
  /** The large hero size. */
  big?: boolean;
}

/** Cover art through the shared image cache, with the shared placeholder when there is none. Decorative (alt=""). */
export function ArtThumb({ imageUrl, round, big }: Props) {
  const src = useImage(imageUrl ?? null);
  const cls = [styles.art, round ? styles.artRound : null, big ? styles.artBig : null].filter(Boolean).join(' ');
  return (
    <span className={cls}>
      <Artwork src={src} />
    </span>
  );
}
