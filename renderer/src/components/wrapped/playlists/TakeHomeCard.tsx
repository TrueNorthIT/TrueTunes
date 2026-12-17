import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useImage } from '../../../hooks/useImage';
import { Artwork } from '../../common/Artwork';
import { CardShell } from '../primitives/CardShell';
import { staggerStyle } from '../primitives/stagger';
import { formatCount } from '../primitives/format';
import type { CardProps } from '../cardTypes';
import { PLAYLIST_COPY, TAKE_HOME_SUB, TAKE_HOME_TITLE, titleFor } from './takeHomeCopy';
import {
  useTakeHomePlaylist,
  usableTracks,
  type QueueState,
  type SaveState,
  type TakeHomePlaylist,
  type TakeHomeTrack,
} from './useTakeHome';
import p from '../primitives/primitives.module.css';
import styles from './takeHome.module.css';

const SAMPLES = 3;

function CoverTile({ url }: { url: string | null }) {
  const src = useImage(url);
  return (
    <span className={styles.coverTile}>
      <Artwork src={src} />
    </span>
  );
}

/** A 2x2 of the first four arts (a tile is the shared placeholder when a track has none). */
export function Cover({ tracks }: { tracks: TakeHomeTrack[] }) {
  const four = Array.from({ length: 4 }, (_, i) => tracks[i]?.imageUrl ?? null);
  return (
    <span className={styles.cover} aria-hidden="true">
      {four.map((u, i) => (
        <CoverTile key={i} url={u} />
      ))}
    </span>
  );
}

interface FormProps {
  index: number;
  playlist: TakeHomePlaylist;
  title: string;
  blurb: string;
  save: SaveState;
  queue: QueueState;
  onSave: () => void;
  onAskQueue: () => void;
  onCancelQueue: () => void;
  onConfirmQueue: () => void;
}

/** One mixtape: the paper form for a playlist, its two actions and their status. Pure: all state comes in as props. */
export function PlaylistForm({
  index,
  playlist,
  title,
  blurb,
  save,
  queue,
  onSave,
  onAskQueue,
  onCancelQueue,
  onConfirmQueue,
}: FormProps) {
  const n = usableTracks(playlist).length;
  const samples = playlist.tracks.slice(0, SAMPLES);
  const queueRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const wasConfirm = useRef(false);
  // Keyboard users: into the question when it opens, back to the button when it closes without a queue.
  useEffect(() => {
    if (queue.status === 'confirm') confirmRef.current?.focus();
    else if (wasConfirm.current && queue.status === 'idle') queueRef.current?.focus();
    wasConfirm.current = queue.status === 'confirm';
  }, [queue.status]);

  const headingId = `take-home-${playlist.id}`;
  const queuing = queue.status === 'queuing';
  const saveBusy = save.status === 'saving';
  const saveDone = save.status === 'saved';

  let saveLine: ReactNode = null;
  if (save.status === 'saving') saveLine = 'Saving the playlist...';
  else if (save.status === 'saved')
    saveLine = (
      <>
        Saved to your playlists.{' '}
        <Link className={styles.link} to={`/playlist/${save.playlistId}`}>
          Open playlist<span className={styles.sr}>: {title}</span>
        </Link>
      </>
    );
  else if (save.status === 'failed') saveLine = `Could not save: ${save.error}`;

  let queueLine: ReactNode = null;
  if (queue.status === 'queuing') queueLine = `Adding ${queue.done + 1} of ${queue.total} to the queue...`;
  else if (queue.status === 'queued') queueLine = `Added ${formatCount(queue.total)} tracks to the office queue.`;
  else if (queue.status === 'failed') queueLine = `Could not queue: ${queue.error}`;

  return (
    <li className={`${styles.form} ${p.stagger}`} style={staggerStyle(index)}>
      <article aria-labelledby={headingId} className={styles.formInner}>
        <Cover tracks={playlist.tracks} />
        <div className={styles.body}>
          <h3 id={headingId} className={styles.name}>
            {title}
          </h3>
          <p className={styles.count}>
            {formatCount(playlist.tracks.length)} {playlist.tracks.length === 1 ? 'track' : 'tracks'}
            <span className={styles.blurb}> · {blurb}</span>
          </p>
          <ol className={styles.samples}>
            {samples.map((t) => (
              <li key={t.uri} className={styles.sample}>
                <span className={styles.sampleTitle}>{t.trackName}</span>
                <span className={styles.sampleArtist}>{t.artist}</span>
              </li>
            ))}
          </ol>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.button}
              onClick={onSave}
              disabled={saveBusy || saveDone || n === 0}
              aria-label={`${saveBusy ? 'Saving...' : saveDone ? 'Saved' : 'Save playlist'}: ${title}`}
            >
              {saveBusy ? 'Saving...' : saveDone ? 'Saved' : 'Save playlist'}
            </button>
            <button
              type="button"
              ref={queueRef}
              className={`${styles.button} ${styles.buttonAlt}`}
              onClick={onAskQueue}
              disabled={queuing || queue.status === 'confirm' || n === 0}
              aria-label={`Queue for the office: ${title}`}
            >
              Queue for the office
            </button>
          </div>
          {queue.status === 'confirm' && (
            <div className={styles.confirm} role="group" aria-label={`Confirm queueing ${title}`}>
              <p className={styles.confirmText}>
                Add {formatCount(n)} {n === 1 ? 'track' : 'tracks'} to the office queue? It plays on the shared
                speakers.
              </p>
              <div className={styles.actions}>
                <button type="button" ref={confirmRef} className={styles.button} onClick={onConfirmQueue}>
                  Yes, add {formatCount(n)}
                </button>
                <button type="button" className={`${styles.button} ${styles.buttonAlt}`} onClick={onCancelQueue}>
                  Cancel
                </button>
              </div>
            </div>
          )}
          <p className={`${styles.status} ${save.status === 'failed' ? styles.statusBad : ''}`} role="status">
            {saveLine}
          </p>
          <p className={`${styles.status} ${queue.status === 'failed' ? styles.statusBad : ''}`} role="status">
            {queueLine}
          </p>
        </div>
      </article>
    </li>
  );
}

function PlaylistFormLive({ index, playlist, year }: { index: number; playlist: TakeHomePlaylist; year: number }) {
  const copy = PLAYLIST_COPY[playlist.id];
  const h = useTakeHomePlaylist(playlist, copy?.saveName(year) ?? `Wrapped ${year}`, year);
  return (
    <PlaylistForm
      index={index}
      playlist={playlist}
      title={titleFor(playlist.id, year)}
      blurb={copy?.blurb ?? ''}
      save={h.save}
      queue={h.queue}
      onSave={() => void h.doSave()}
      onAskQueue={h.askQueue}
      onCancelQueue={h.cancelQueue}
      onConfirmQueue={() => void h.confirmQueue()}
    />
  );
}

/** The last card: three take-home playlists. Empty ones are skipped; with none left the card is not built at all. */
export function TakeHomeCard({ playlists, year }: CardProps & { playlists: TakeHomePlaylist[]; year: number }) {
  const shown = playlists.filter((pl) => pl.tracks.length > 0);
  return (
    <CardShell kicker={TAKE_HOME_TITLE.kicker} heading={TAKE_HOME_TITLE.heading} sub={TAKE_HOME_SUB}>
      <ul className={styles.list} data-testid="wrapped-take-home">
        {shown.map((pl, i) => (
          <PlaylistFormLive key={pl.id} index={i} playlist={pl} year={year} />
        ))}
      </ul>
    </CardShell>
  );
}
