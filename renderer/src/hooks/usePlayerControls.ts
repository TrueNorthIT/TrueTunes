import { useEffect, useRef, useState } from 'react';
import { getActiveProvider } from '../providers';
import type { PlaybackState } from './usePlayback';

/**
 * The volume a player shows and sets: follows the group's volume unless the user is mid-drag, and sends a change
 * 150ms after the last one. Shared by the player bar's popover and the phone's Now playing slider.
 */
export function useVolumeControl(volume: number, { sendOnUnmount = false }: { sendOnUnmount?: boolean } = {}) {
  const [localVol, setLocalVol] = useState(volume);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const preMuteRef = useRef<number>(volume > 0 ? volume : 50);
  /** A change waiting out its 150ms, or null. */
  const pendingRef = useRef<number | null>(null);
  /** True while our latest set-volume request is in flight. */
  const inflightRef = useRef(false);
  /** Numbers each request, so only the latest one's answer counts. */
  const seqRef = useRef(0);
  /** The group's volume as last pushed, to fall back to when a request fails. */
  const volumeRef = useRef(volume);

  // Sync incoming WS volume only while the user isn't dragging and no change of ours is in
  // flight: a push for an older click can still arrive after a newer one was sent, and
  // letting it land would snap the widget back to a value we've already moved past.
  const dragging = useRef(false);
  useEffect(() => {
    volumeRef.current = volume;
    if (dragging.current || inflightRef.current) return;
    setLocalVol(volume);
  }, [volume]);

  const commitVolume = (val: number) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    pendingRef.current = val;
    debounceRef.current = setTimeout(() => {
      pendingRef.current = null;
      // From the send until its answer, every push we receive may be older than this value. A newer request
      // supersedes it (clicks after the send start another), so only the latest one's answer is applied. A failed
      // request goes back to the group's volume as last pushed.
      const seq = ++seqRef.current;
      inflightRef.current = true;
      const settle = (shown: () => number) => {
        if (seq !== seqRef.current) return;
        inflightRef.current = false;
        if (!dragging.current && pendingRef.current === null) setLocalVol(shown());
      };
      void getActiveProvider()
        .setVolume(val)
        .then(
          () => settle(() => val),
          () => settle(() => volumeRef.current)
        );
      dragging.current = false;
    }, 150);
  };

  const setVolume = (val: number) => {
    setLocalVol(val);
    if (val > 0) preMuteRef.current = val;
    commitVolume(val);
  };

  const step = (delta: number) => {
    setLocalVol((prev) => {
      const next = Math.max(0, Math.min(100, prev + delta));
      if (next === prev) return prev;
      if (next > 0) preMuteRef.current = next;
      commitVolume(next);
      return next;
    });
  };

  const toggleMute = () => {
    if (localVol > 0) {
      preMuteRef.current = localVol;
      setLocalVol(0);
      commitVolume(0);
    } else {
      const restored = preMuteRef.current > 0 ? preMuteRef.current : 50;
      setLocalVol(restored);
      commitVolume(restored);
    }
  };

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      // The phone's slider lives on a page that can close within the 150ms: the last change still goes out.
      if (sendOnUnmount && pendingRef.current !== null) void getActiveProvider().setVolume(pendingRef.current);
    };
  }, [sendOnUnmount]);

  return {
    localVol,
    muted: localVol === 0,
    setVolume,
    step,
    toggleMute,
    /** Call when a drag starts, so a volume push from the room doesn't move the thumb under the finger. */
    startDrag: () => {
      dragging.current = true;
    },
  };
}

/** Shuffle and repeat toggles for the active group. `onShuffle` runs after a shuffle change (the queue reorders). */
export function usePlayModeToggles(playback: Pick<PlaybackState, 'shuffle' | 'repeat'>, onShuffle: () => void) {
  const { shuffle: rawShuffle, repeat: rawRepeat } = playback;
  const refresh = () => getActiveProvider().refreshPlayback();

  const toggleShuffle = () => getActiveProvider().setPlayModes({ shuffle: !rawShuffle }).then(refresh).then(onShuffle);

  const toggleRepeat = () => {
    const next = rawRepeat === 'none' ? 'all' : rawRepeat === 'all' ? 'one' : 'none';
    void getActiveProvider()
      .setPlayModes({ repeat: next as 'none' | 'one' | 'all' })
      .then(refresh);
  };

  return { toggleShuffle, toggleRepeat };
}
