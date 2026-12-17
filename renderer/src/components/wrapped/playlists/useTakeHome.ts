import { useCallback, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useDisplayName } from '../../../hooks/useDisplayName';
import { playlistKeys } from '../../../hooks/usePlaylists';
import { useQueueActions } from '../../../hooks/useQueueActions';
import type { SonosItem } from '../../../types/sonos';

/** The shape this card needs from a generated playlist (what the server's WrappedPlaylist carries). */
export interface TakeHomeTrack {
  uri: string;
  serviceId: string | null;
  accountId: string | null;
  trackName: string;
  artist: string;
  imageUrl: string | null;
  count: number;
}
export interface TakeHomePlaylist {
  id: string;
  tracks: TakeHomeTrack[];
}

export type SaveState =
  | { status: 'idle' }
  | { status: 'saving' }
  | { status: 'saved'; playlistId: string }
  | { status: 'failed'; error: string };
export type QueueState =
  | { status: 'idle' }
  | { status: 'confirm' }
  | { status: 'queuing'; done: number; total: number }
  | { status: 'queued'; total: number }
  | { status: 'failed'; error: string };

const IDLE = { status: 'idle' } as const;

// A card remounts on every visit: remember what was saved so a second visit cannot make a duplicate.
const saved = new Map<string, string>();
/** Tests only. */
export function resetTakeHomeMemory() {
  saved.clear();
}

/** Tracks that carry the ids Sonos and the playlist store need. */
export const usableTracks = (p: TakeHomePlaylist) => p.tracks.filter((t) => t.uri && t.serviceId && t.accountId);

const toSonosItem = (t: TakeHomeTrack): SonosItem => ({
  type: 'TRACK',
  title: t.trackName,
  artist: t.artist,
  imageUrl: t.imageUrl ?? undefined,
  id: { objectId: t.uri, serviceId: t.serviceId ?? '', accountId: t.accountId ?? '' },
});

/** Save and queue for one playlist. Save creates it in one write; queue goes through the app's own add-to-queue. */
export function useTakeHomePlaylist(
  playlist: TakeHomePlaylist,
  saveName: string,
  year: number,
  opts?: { initialSave?: SaveState; initialQueue?: QueueState }
) {
  const userName = useDisplayName();
  const queryClient = useQueryClient();
  const { addToQueue } = useQueueActions();
  const memoKey = `${userName ?? ''}:${year}:${playlist.id}`;
  const [save, setSave] = useState<SaveState>(() => {
    const id = saved.get(memoKey);
    return id ? { status: 'saved', playlistId: id } : (opts?.initialSave ?? IDLE);
  });
  const [queue, setQueue] = useState<QueueState>(opts?.initialQueue ?? IDLE);
  const busy = useRef(false);
  const queueBusy = useRef(false);

  const doSave = useCallback(async () => {
    if (busy.current || save.status === 'saved') return;
    busy.current = true;
    setSave({ status: 'saving' });
    try {
      const tracks = usableTracks(playlist).map((t) => ({
        uri: t.uri,
        trackName: t.trackName,
        artist: t.artist,
        imageUrl: t.imageUrl,
        serviceId: t.serviceId ?? '',
        accountId: t.accountId ?? '',
      }));
      const doc = await window.sonos.createPlaylist(saveName, false, tracks);
      if (!doc?.id) throw new Error('The playlist was not created');
      saved.set(memoKey, doc.id);
      setSave({ status: 'saved', playlistId: doc.id });
      if (userName) void queryClient.invalidateQueries({ queryKey: playlistKeys.owned(userName) });
    } catch (e) {
      setSave({ status: 'failed', error: e instanceof Error && e.message ? e.message : 'Could not save the playlist' });
    } finally {
      busy.current = false;
    }
  }, [playlist, saveName, memoKey, queryClient, userName, save.status]);

  const askQueue = useCallback(() => setQueue((q) => (q.status === 'queuing' ? q : { status: 'confirm' })), []);
  const cancelQueue = useCallback(() => setQueue(IDLE), []);

  const confirmQueue = useCallback(async () => {
    if (queueBusy.current) return;
    queueBusy.current = true;
    const tracks = usableTracks(playlist);
    try {
      for (let i = 0; i < tracks.length; i++) {
        setQueue({ status: 'queuing', done: i, total: tracks.length });
        await addToQueue(toSonosItem(tracks[i]), -1);
      }
      setQueue({ status: 'queued', total: tracks.length });
    } catch (e) {
      setQueue({ status: 'failed', error: e instanceof Error && e.message ? e.message : 'Could not queue the tracks' });
    } finally {
      queueBusy.current = false;
    }
  }, [playlist, addToQueue]);

  return { save, queue, doSave, askQueue, cancelQueue, confirmQueue };
}
