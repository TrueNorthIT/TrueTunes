import { useNavigate } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { geniusFirstParagraph, primaryArtistName } from '../../lib/homeData';
import { useOpenItem } from '../../hooks/useOpenItem';
import { useResolveAndOpen } from '../../hooks/useResolveAndOpen';
import { useImage } from '../../hooks/useImage';
import { useNowPlaying } from '../../hooks/useNowPlaying';
import { useFollowActiveLine, useLiveLyrics } from '../../hooks/useLiveLyrics';
import { useAttribution, resolveAttribution } from '../../hooks/useAttribution';
import { useGeniusDescription } from '../../hooks/useGeniusDescription';
import type { PlaybackState } from '../../hooks/usePlayback';
import { withArtworkSize } from '../../lib/artworkUrl';
import { Artwork } from '../common/Artwork';
import { PlaybackTime } from '../common/SeekBar';
import { LiveWavyProgress } from '../common/WavyProgress';
import { QueuerChip } from '../common/QueuerChip';
import styles from './NowPlayingBand.module.css';

/** The Now playing band's progress line: the one part of the band that moves every second. */
function NowProgress({ paused }: { paused: boolean }) {
  return (
    <div className={styles.nowProgress}>
      <PlaybackTime part="elapsed" className={styles.nowTime} />
      <LiveWavyProgress paused={paused} />
      <PlaybackTime part="duration" className={styles.nowTime} />
    </div>
  );
}

/** Now playing card and live synced lyrics. No transport controls: the player bar has them. */
export function NowPlayingBand({
  playback,
  imageByUser,
}: {
  playback: PlaybackState;
  imageByUser: Map<string, string | null | undefined>;
}) {
  const navigate = useNavigate();
  const openItem = useOpenItem();
  const { resolveAndOpen } = useResolveAndOpen();
  const np = useNowPlaying(playback);
  const attribution = useAttribution();
  const sharp = useImage(np.artUrlRaw ? withArtworkSize(np.artUrlRaw, 600) : null);
  const art = sharp ?? np.cachedArt;
  const queuer = resolveAttribution(attribution, {
    id: np.currentObjectId,
    title: np.displayTrack,
    artist: np.displayArtist,
  });
  const trackKey = np.currentObjectId ?? np.displayTrack;
  const profile = (user: string) => navigate(`/profile/${encodeURIComponent(user)}`);

  // First paragraph of the Genius description; hidden (no skeleton) until there is one.
  const { description, isLoading: aboutLoading } = useGeniusDescription(np.displayTrack, np.displayArtist);
  const blurb = geniusFirstParagraph(description);

  const lyr = useLiveLyrics(np);
  const { activeLine } = lyr;
  const plain = lyr.plain.slice(0, 5);
  const lyricsPending = lyr.pending;
  // Keep the box while the current track's lyrics resolve; hide only once settled with nothing.
  const showLyrics = lyricsPending || lyr.hasLyrics;

  // Keep the active line about 40% of the way down the box.
  const { boxRef, lineRefs } = useFollowActiveLine(activeLine, 0.4);

  const openAlbum = () =>
    np.albumItem
      ? openItem(np.albumItem)
      : void resolveAndOpen(np.albumName || np.displayTrack, 'album', { artist: np.displayArtist });
  const openArtist = () =>
    np.artistItem ? openItem(np.artistItem) : void resolveAndOpen(primaryArtistName(np.displayArtist), 'artist');
  const openLyrics = () => void navigate('/lyrics');

  return (
    <section className={`${styles.band}${showLyrics ? '' : ' ' + styles.bandSolo}`} aria-label="Now playing">
      <div
        className={styles.nowCard}
        style={np.dominantColor ? ({ '--wash': np.dominantColor } as React.CSSProperties) : undefined}
      >
        <button
          type="button"
          className={styles.nowArt}
          onClick={openAlbum}
          onMouseEnter={np.prefetchAlbum}
          aria-label={`Open album ${np.albumName ?? np.displayTrack}`}
        >
          {/* Keyed by track: a new track remounts this and the art settles in on a spring (CSS, no JS per frame). */}
          <span key={trackKey} className={styles.artSwap}>
            <Artwork src={art} placeholderClassName={styles.jumpArtPh} />
          </span>
        </button>
        <div className={styles.nowInfo}>
          <span className={styles.nowLabel}>Now playing</span>
          <h2 className={styles.nowTitle}>
            <button
              type="button"
              className={styles.titleBtn}
              onClick={openAlbum}
              onMouseEnter={np.prefetchAlbum}
              aria-label={`${np.displayTrack}, open album`}
            >
              <span key={trackKey} className={styles.titleSwap}>
                {np.displayTrack}
              </span>
            </button>
          </h2>
          <div className={styles.nowMeta}>
            <button
              type="button"
              className={`${styles.artistBtn} ${styles.metaArtist}`}
              onClick={openArtist}
              aria-label={`${np.displayArtist}, open artist`}
            >
              {np.displayArtist}
            </button>
            {np.albumName && (
              <>
                <span className={styles.metaDot} aria-hidden="true">
                  ·
                </span>
                <button
                  type="button"
                  className={`${styles.artistBtn} ${styles.metaAlbum}`}
                  onClick={openAlbum}
                  aria-label={`${np.albumName}, open album`}
                >
                  {np.albumName}
                </button>
              </>
            )}
          </div>
          {queuer && (
            <QueuerChip
              className={styles.queuerChip}
              user={queuer.user}
              imageUrl={imageByUser.get(queuer.user)}
              onOpen={() => void profile(queuer.user)}
            />
          )}
          <NowProgress paused={!playback.isPlaying} />
          {aboutLoading && !blurb && (
            <div className={styles.about} aria-label="About this track" aria-busy="true">
              {['100%', '92%', '58%'].map((w) => (
                <span key={w} className={`skeleton ${styles.aboutSkel}`} style={{ width: w }} />
              ))}
            </div>
          )}
          {blurb && (
            <div className={styles.about} aria-label="About this track">
              <p className={styles.aboutText}>{blurb}</p>
            </div>
          )}
        </div>
      </div>

      {showLyrics && (
        <div className={styles.lyricsBox} role="group" aria-label="Lyrics" aria-busy={lyricsPending}>
          {/* The whole box opens the lyrics page: this button stretches over it (::after), so the lines aren't inside it. */}
          <button
            type="button"
            className={styles.lyricsLink}
            onClick={openLyrics}
            // Its ::after covers the whole lyrics box, which is the tap target (the journey's check measures the label).
            data-tap-ok=""
            aria-label="Lyrics, open full lyrics"
          >
            <span className={styles.nowLabel}>Lyrics</span>
            <span className={styles.lyricsOpen} aria-hidden="true">
              <ArrowUpRight size={18} />
            </span>
          </button>
          <div ref={boxRef} className={styles.lyricsScroll}>
            {lyricsPending ? (
              <div className={styles.lyricsSkel}>
                {['70%', '55%', '80%', '45%', '65%'].map((w) => (
                  <span key={w} className={`skeleton ${styles.lyricSkel}`} style={{ width: w }} />
                ))}
              </div>
            ) : lyr.lines.length > 0 ? (
              <div className={styles.lyricsPad}>
                {lyr.lines.map((line, i) => (
                  <div
                    key={i}
                    ref={(el) => {
                      lineRefs.current[i] = el;
                    }}
                    className={`${styles.lyricLine}${i === activeLine ? ' ' + styles.lyricActive : ''}`}
                    style={
                      activeLine >= 0 ? { opacity: Math.max(0.18, 1 - Math.abs(i - activeLine) * 0.24) } : undefined
                    }
                  >
                    {line.text}
                  </div>
                ))}
              </div>
            ) : (
              <div className={styles.lyricsPad}>
                {plain.map((l, i) => (
                  <div key={i} className={`${styles.lyricLine} ${styles.lyricPlain}`}>
                    {l}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
