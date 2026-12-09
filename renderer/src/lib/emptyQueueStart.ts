// Starting an empty queue the way the Sonos app does.
//
// After the queue is cleared (or sits idle overnight) Sonos can detach it from the room: an add through the queue
// API still succeeds, but into a queue the room no longer plays, so Play does nothing and the Sonos app shows the
// queue empty. The Sonos app never adds to an empty queue; it sends playback `loadContent` with REPLACE and PLAY,
// which gives the room a fresh queue (and Sonos then pushes its new queueId). We do the same, but only once Sonos
// itself says the queue is empty, so REPLACE can never wipe the office queue.

import { getActiveProvider } from '../providers';

/** What an add sends to the queue API: ids without the `sn_` account prefix. */
export interface QueueAddBody {
  id: { objectId?: string; serviceId?: string; accountId?: string };
  type: string;
}

/** The `loadContent` the Sonos app sends for content picked into an empty queue (captured from web.sonos.com). */
export function loadContentPayload(body: QueueAddBody, defaults?: string): Record<string, unknown> {
  const accountId = body.id.accountId;
  return {
    type: body.type,
    id: {
      objectId: body.id.objectId,
      accountId: accountId && !accountId.startsWith('sn_') ? `sn_${accountId}` : accountId,
      serviceId: body.id.serviceId,
    },
    playbackAction: 'PLAY',
    playModes: { shuffle: false },
    ...(defaults ? { defaults } : {}),
    queueAction: 'REPLACE',
  };
}

/** A bridge error (`{ error }`) or a Sonos one (`{ errorCode }`, a globalError). */
function failed(result: unknown): boolean {
  if (!result || typeof result !== 'object') return false;
  const r = result as { error?: unknown; errorCode?: unknown };
  return !!r.error || !!r.errorCode;
}

/**
 * Loads `body` into the room if, and only if, Sonos reports the queue empty. `'notEmpty'` (or a queue we could not
 * read) means nothing was sent and the caller adds as usual; `'failed'` means loadContent was refused.
 */
export async function startEmptyQueue(
  body: QueueAddBody,
  defaults?: string
): Promise<'started' | 'notEmpty' | 'failed'> {
  const provider = getActiveProvider();
  const current = await provider.getQueue({ count: 1, offset: 0 }).catch(() => null);
  if (!current || current.error || current.items.length > 0) return 'notEmpty';
  try {
    return failed(await provider.loadContent(loadContentPayload(body, defaults))) ? 'failed' : 'started';
  } catch {
    return 'failed';
  }
}
