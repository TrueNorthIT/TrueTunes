import { app, HttpRequest, HttpResponseInit, InvocationContext } from '@azure/functions';
import { CosmosClient } from '@azure/cosmos';
import type { TrackMeta } from '../shared/musicStats';
import { computeWrapped, WRAPPED_CUTOFFS, WrappedEvent, WrappedResult, WrappedScore } from '../shared/wrapped';
import { londonYearBounds, parseWrappedYear } from '../shared/londonYear';

// A year of events is read per computation, so keep each year's answer for a
// few minutes per instance: Wrapped is a look-back, not a live feed.
const CACHE_MS = 10 * 60_000;
// Once a year's cut-off has passed its data can no longer change, so keep it longer.
const FROZEN_CACHE_MS = 6 * 3_600_000;
// computeWrapped does the exact London filtering; the query just brackets the year.
const MARGIN_MS = 36 * 3_600_000;
const cache = new Map<number, { at: number; ttlMs: number; body: WrappedResult }>();

export interface WrappedData {
  events: WrappedEvent[];
  tracks: Array<{ id: string } & TrackMeta>;
  scores: WrappedScore[];
}
export type WrappedLoader = (connStr: string, fromMs: number, toMs: number) => Promise<WrappedData>;

export const loadWrappedData: WrappedLoader = async (connStr, fromMs, toMs) => {
  const dbName = process.env['COSMOS_DATABASE'] ?? 'truetunes';
  const eventsName = process.env['COSMOS_CONTAINER'] ?? 'events';
  const tracksName = process.env['COSMOS_TRACKS_CONTAINER'] ?? 'tracks';
  const scoresName = process.env['COSMOS_SCORES_CONTAINER'] ?? 'scores';
  const db = new CosmosClient(connStr).database(dbName);
  const range = [
    { name: '@from', value: fromMs },
    { name: '@to', value: toMs },
  ];
  const [events, tracks, scores] = await Promise.all([
    db
      .container(eventsName)
      .items.query<WrappedEvent>({
        query:
          'SELECT c.userId, c.eventType, c.uri, c.trackName, c.artist, c.album, c.albumId, c.serviceId, c.accountId, c.imageUrl, c.timestamp FROM c ' +
          'WHERE c.timestamp >= @from AND c.timestamp < @to',
        parameters: range,
      })
      .fetchAll(),
    db
      .container(tracksName)
      .items.query<{ id: string } & TrackMeta>('SELECT c.id, c.durationMs, c.explicit FROM c')
      .fetchAll()
      // The tracks table is optional: without it the length-based stats are just empty.
      .catch(() => ({ resources: [] as Array<{ id: string } & TrackMeta> })),
    db
      .container(scoresName)
      .items.query<WrappedScore>({
        query: 'SELECT c.userName, c.total, c.completedAt FROM c WHERE c.completedAt >= @from AND c.completedAt < @to',
        parameters: range,
      })
      .fetchAll()
      // The scores table is optional too: without it there is no Queuedle card.
      .catch(() => ({ resources: [] as WrappedScore[] })),
  ]);
  return { events: events.resources, tracks: tracks.resources, scores: scores.resources };
};

export function createWrappedHandler(load: WrappedLoader = loadWrappedData) {
  return async function wrappedHandler(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
    const year = parseWrappedYear(request.query.get('year'));
    if (year === null) {
      return { status: 400, jsonBody: { error: 'year must be a four-digit year from 2026 to next year' } };
    }

    const connStr = process.env['COSMOS_CONNECTION_STRING'];
    if (!connStr) {
      context.error('[wrapped] COSMOS_CONNECTION_STRING is not set');
      return { status: 500, jsonBody: { error: 'Cosmos not configured' } };
    }

    const hit = cache.get(year);
    if (hit && Date.now() - hit.at < hit.ttlMs) {
      return { jsonBody: hit.body };
    }

    try {
      const { startMs, endMs } = londonYearBounds(year);
      // A year with a cut-off never reads past it (plus the margin: computeWrapped does the exact filtering).
      const cutoffMs: number | undefined = WRAPPED_CUTOFFS[year];
      const toMs = (cutoffMs ?? endMs) + MARGIN_MS;
      const startedAt = Date.now();
      const data = await load(connStr, startMs - MARGIN_MS, toMs);
      const meta = new Map<string, TrackMeta>(
        data.tracks.map((t) => [t.id, { durationMs: t.durationMs, explicit: t.explicit }])
      );
      const body = computeWrapped(data.events, meta, data.scores, { year, cutoffMs });
      // Frozen only if the cut-off had already passed before the data was read.
      const frozen = cutoffMs !== undefined && startedAt >= cutoffMs;
      cache.set(year, { at: Date.now(), ttlMs: frozen ? FROZEN_CACHE_MS : CACHE_MS, body });
      context.log(
        `[wrapped] year=${year} events=${data.events.length} tracks=${data.tracks.length} scores=${data.scores.length}`
      );
      return { jsonBody: body };
    } catch (err) {
      context.error(`[wrapped] year=${year} failed:`, err);
      return { status: 500, jsonBody: { error: 'Could not build Wrapped' } };
    }
  };
}

export const wrappedHandler = createWrappedHandler();

/** Test hook: forget every cached year. */
export function clearWrappedCache(): void {
  cache.clear();
}

app.http('wrapped', {
  methods: ['GET'],
  route: 'wrapped',
  authLevel: 'anonymous',
  handler: wrappedHandler,
});
