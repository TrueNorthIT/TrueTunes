import { useContext, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ListPlus } from 'lucide-react';
import { indicesToUndo, neverPlayedTag, pickReason } from '../../lib/homeData';
import { useQueueActions } from '../../hooks/useQueueActions';
import { useDisplayName } from '../../hooks/useDisplayName';
import { useChampion } from '../../lib/champion';
import { getActiveProvider } from '../../providers';
import type { NormalizedQueueItem } from '../../types/provider';
import { namesFromBecause } from '../../lib/pickExplanation';
import { useToast } from '../common/Toast';
import { PersonName } from '../common/PersonName';
import { UserAvatar } from '../common/UserAvatar';
import { PickInfoTip } from '../common/PickInfoTip';
import { PillButton } from '../common/PillButton';
import { ArtCard } from '../common/ArtCard';
import { FanBubbles } from '../common/FanBubbles';
import { SectionCard, SeeAll } from '../common/SectionCard';
import { TrackRow } from '../common/TrackRow';
import { ArtistLinks, NavContext, type NavTrack } from './homeNav';
import { usePicks, type Pick } from './usePicks';
import styles from './PicksSection.module.css';

/** Compact row: art, "title — artist", muted reason line, and a + on hover or focus. */
function PickRow({ t, reason, onAdd }: { t: NavTrack; reason?: string; onAdd?: () => void }) {
  const nav = useContext(NavContext);
  return (
    <TrackRow
      title={t.title}
      artists={<ArtistLinks t={t} />}
      imageUrl={t.imageUrl}
      reason={reason}
      onOpen={() => nav.openAlbum(t)}
      onAdd={onAdd}
      onContextMenu={(e) => nav.menu(t, e)}
      onMouseEnter={() => nav.prefetch(t)}
    />
  );
}

/** The artwork is the card: title and artist sit on a soft scrim over the lower part. */
function PickCard({
  size,
  label,
  t,
  photoUrl,
  onAdd,
  className,
  why,
  imageFor,
}: {
  size: 'large' | 'medium';
  label: string;
  t: NavTrack;
  photoUrl?: string | null;
  onAdd: () => void;
  className?: string;
  why: Parameters<typeof PickInfoTip>[0];
  imageFor?: (user: string) => string | null | undefined;
}) {
  const nav = useContext(NavContext);
  // Who it's for, sized by their queues of the artist. Older servers send no counts: the names in the reason,
  // all one size. A pick like "Like Muse, which the room plays" names nobody and gets no cloud.
  const people = why.fans ?? namesFromBecause(why.because).map((user) => ({ user }));
  return (
    <ArtCard
      size={size}
      className={className}
      label={label}
      title={t.title}
      sub={<ArtistLinks t={t} />}
      imageUrl={t.imageUrl}
      photoUrl={photoUrl}
      openLabel={`Open album ${t.album ?? t.title}`}
      onOpen={() => nav.openAlbum(t)}
      info={<PickInfoTip {...why} />}
      aside={<FanBubbles people={people} size={size} imageFor={imageFor} viewer={why.viewer} />}
      // With a cloud, the reason waits for a hover on it (or focus); without one it stays in view.
      reasonOnHover={people.length > 0}
      onAdd={onAdd}
      onContextMenu={(e) => nav.menu(t, e)}
      onMouseEnter={() => nav.prefetch(t)}
    />
  );
}

/** The Picks card: a lead pick, two featured, and lists beneath them, plus who's in and Queue all. */
export function PicksSection({
  isAuthed,
  inOffice,
  solo,
  imageByUser,
  queueItems,
}: {
  isAuthed: boolean;
  inOffice: string[];
  solo: boolean;
  imageByUser: Map<string, string | null | undefined>;
  queueItems: NormalizedQueueItem[];
}) {
  const navigate = useNavigate();
  const displayName = useDisplayName();
  const { showToast } = useToast();
  const { addToQueue: onAddToQueue } = useQueueActions();
  const lastWeekWinner = useChampion();
  const isChampion = (u: string) =>
    !!lastWeekWinner && u.trim().toLowerCase() === lastWeekWinner.userName.trim().toLowerCase();
  const imageFor = (user: string) => imageByUser.get(user);
  const { picks, picksBusy, lead, featured, listA, listB, wash, addPick } = usePicks(isAuthed, inOffice, queueItems);
  const pickRow = (p: Pick) => (
    <PickRow key={p.key} t={p.t} reason={neverPlayedTag(p.because) ?? undefined} onAdd={addPick(p)} />
  );
  const queueRef = useRef(queueItems);
  useEffect(() => {
    queueRef.current = queueItems;
  }, [queueItems]);

  const queueAll = () => {
    const added = picks.map((p) => ({ id: p.t.uri ?? p.key ?? '', title: p.t.title, artist: p.t.artist }));
    picks.forEach((p) => void onAddToQueue(p.item, -1, { attribute: false }));
    showToast(`Queued ${picks.length} pick${picks.length === 1 ? '' : 's'}`, 'info', {
      durationMs: 6000,
      action: {
        label: 'Undo',
        onClick: () => {
          // Only what is still in the queue from this batch; anything else is left alone.
          const indices = indicesToUndo(queueRef.current, added);
          if (indices.length)
            void getActiveProvider()
              .removeFromQueue(indices)
              .catch(() => showToast('Could not undo'));
        },
      },
    });
  };

  if (!(picksBusy || picks.length > 0)) return null;

  return (
    <SectionCard
      expressive
      featured
      wash={wash}
      className={styles.section}
      title={inOffice.length ? (solo ? 'Picks for you' : "Picks for who's in") : 'Picks for the whole office'}
      headContent={
        inOffice.length > 0 && !solo ? (
          <ul className={styles.faces} aria-label="In the office">
            {inOffice.slice(0, 8).map((u) => (
              <li key={u}>
                <button
                  type="button"
                  className={styles.face}
                  title={isChampion(u) ? `${u}'s profile · last week's Queuedle champion` : `${u}'s profile`}
                  onClick={() => void navigate(`/profile/${encodeURIComponent(u)}`)}
                >
                  <UserAvatar name={u} imageUrl={imageByUser.get(u)} className={styles.faceAvatar} />
                  <PersonName name={u} className={styles.faceName} />
                </button>
              </li>
            ))}
          </ul>
        ) : undefined
      }
      actions={
        <>
          {picks.length > 0 && (
            <PillButton
              variant="ghost"
              className={styles.queueAll}
              onClick={queueAll}
              title="Add every pick to the queue"
            >
              <ListPlus size={14} aria-hidden="true" /> Queue all
            </PillButton>
          )}
          <SeeAll onClick={() => void navigate('/discover')} />
        </>
      }
    >
      {!lead ? (
        <div className={styles.msg}>Digging for something new…</div>
      ) : (
        <div className={styles.picksLayout}>
          <PickCard
            size="large"
            className={styles.picksLead}
            label={pickReason(lead.because, displayName, lead.why.fans)}
            t={lead.t}
            photoUrl={lead.photo}
            onAdd={addPick(lead)}
            why={lead.why}
            imageFor={imageFor}
          />
          {[featured[0], featured[1]].map((p, i) =>
            p ? (
              <div key={p.key} className={styles.picksCol}>
                <PickCard
                  size="medium"
                  label={pickReason(p.because, displayName, p.why.fans)}
                  t={p.t}
                  photoUrl={p.photo}
                  onAdd={addPick(p)}
                  why={p.why}
                  imageFor={imageFor}
                />
                <ul className={styles.list}>{(i === 0 ? listA : listB).map(pickRow)}</ul>
              </div>
            ) : null
          )}
        </div>
      )}
    </SectionCard>
  );
}
