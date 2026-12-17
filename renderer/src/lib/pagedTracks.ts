/** Tracks requested per browse call. */
export const TRACK_PAGE_SIZE = 50;
/** Upper bound on tracks collected, so a bad response can never loop forever. */
export const MAX_TRACKS = 2000;

export interface TrackPage<T> {
  items: T[];
  /** The total Sonos reports for the container, when it does. */
  total?: number;
}

/**
 * Collects every page of a container's tracks, starting from the first page already fetched.
 * With a reported total it fetches until that many are held; without one it keeps going while a
 * page comes back full. An empty page, a failed page (the tracks so far are kept) or MAX_TRACKS stops it.
 */
export async function collectTrackPages<T>(
  first: TrackPage<T>,
  fetchPage: (offset: number) => Promise<TrackPage<T> | null>,
  pageSize = TRACK_PAGE_SIZE,
  max = MAX_TRACKS
): Promise<T[]> {
  const all = [...first.items];
  let last = first;
  while (all.length < max && last.items.length > 0) {
    const more = last.total != null ? all.length < last.total : last.items.length >= pageSize;
    if (!more) break;
    let page: TrackPage<T> | null;
    try {
      page = await fetchPage(all.length);
    } catch {
      break;
    }
    if (!page || page.items.length === 0) break;
    all.push(...page.items);
    last = { items: page.items, total: page.total ?? first.total };
  }
  return all.slice(0, max);
}
