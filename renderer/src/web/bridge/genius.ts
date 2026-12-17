// Genius lookups: src/ipc/genius.ts, through the gateway. The gateway holds the Genius token (/genius/api is
// api.genius.com with it) and fronts Genius's unofficial web API (/genius/web is genius.com/api), so the browser
// never holds a token and never needs Genius to allow another origin. Every lookup answers "no result" on any
// failure, as on the desktop.

import type { Gateway } from './gateway';
import { albumBaseTitle, geniusHasText, pickAlbumHits, pickArtistHit } from './geniusMatch';

const q = (s: string) => encodeURIComponent(s);

export function createGenius(gateway: Gateway) {
  /** A JSON GET through the gateway. Throws on a non-2xx or a missing token. */
  async function get(path: string): Promise<unknown> {
    const res = await gateway.fetch(path);
    if (!res) throw new Error('No Entra token');
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${path.split('?')[0]}`);
    return res.json();
  }
  const api = (path: string) => get(`/genius/api/${path}`);
  const web = (path: string) => get(`/genius/web/${path}`);

  return {
    async geniusDescription(trackName: string, artistName: string): Promise<GeniusDomNode | null> {
      try {
        type Search = { response: { hits: { result: { id: number } }[] } };
        const search = (await api(`search?q=${q(`${trackName} ${artistName}`)}`)) as Search;
        const songId = search.response?.hits?.[0]?.result?.id;
        if (!songId) return null;
        type Song = { response: { song: { description: { dom: GeniusDomNode } } } };
        return ((await api(`songs/${songId}`)) as Song).response?.song?.description?.dom ?? null;
      } catch {
        return null;
      }
    },

    async geniusArtist(artistName: string, trackHint?: string): Promise<GeniusArtistInfo | null> {
      try {
        type Hit = { result: { primary_artist: { id: number; name: string } } };
        const query = trackHint ? `${trackHint} ${artistName}` : artistName;
        const search = (await api(`search?q=${q(query)}`)) as { response: { hits: Hit[] } };
        // A near miss is worse than nothing: Genius once handed back Wiley's names and bio for another artist.
        const artistId = pickArtistHit(search.response?.hits ?? [], artistName)?.result.primary_artist.id;
        if (!artistId) return null;

        type Artist = {
          response: {
            artist: {
              description: { dom: GeniusDomNode };
              alternate_names: string[];
              image_url: string | null;
              header_image_url: string | null;
              instagram_name: string | null;
              twitter_name: string | null;
              url: string | null;
            };
          };
        };
        const a = ((await api(`artists/${artistId}`)) as Artist).response?.artist;
        if (!a) return null;
        return {
          description: a.description?.dom ?? null,
          alternateNames: a.alternate_names ?? [],
          imageUrl: a.image_url ?? null,
          headerImageUrl: a.header_image_url ?? null,
          instagram: a.instagram_name ?? null,
          twitter: a.twitter_name ?? null,
          url: a.url ?? null,
        };
      } catch {
        return null;
      }
    },

    async geniusAlbumYear(albumName: string, artistName: string): Promise<number | null> {
      try {
        type Hit = {
          result: { primary_artist: { name: string }; release_date_components: { year: number | null } | null };
        };
        const search = (await api(`search?q=${q(`${albumName} ${artistName}`)}`)) as { response: { hits: Hit[] } };
        const hits = (search.response?.hits ?? []).filter((h) => h.result.primary_artist);
        // Only this artist's hit: falling back to the first hit gave a stranger's song year.
        return pickArtistHit(hits, artistName)?.result?.release_date_components?.year ?? null;
      } catch {
        return null;
      }
    },

    async geniusArtistAlbums(artistName: string): Promise<Array<{ name: string; year: number | null }>> {
      try {
        type Search = { response: { sections: { hits: { result: { id: number; name: string } }[] }[] } };
        const search = (await web(`search/artist?q=${q(artistName)}`)) as Search;
        const hits = search.response?.sections?.[0]?.hits ?? [];
        const lower = artistName.toLowerCase();
        const artist = (hits.find((h) => h.result.name?.toLowerCase() === lower) ?? hits[0])?.result;
        if (!artist) return [];

        type Albums = {
          response: {
            albums: { name: string; release_date_components: { year: number | null } | null }[];
            next_page: number | null;
          };
        };
        const out: { name: string; year: number | null }[] = [];
        for (let page: number | null = 1, n = 0; page && n < 4; n++) {
          const data = (await web(`artists/${artist.id}/albums?per_page=50&page=${page}`)) as Albums;
          for (const a of data.response?.albums ?? [])
            out.push({ name: a.name, year: a.release_date_components?.year ?? null });
          page = data.response?.next_page ?? null;
        }
        return out;
      } catch {
        return [];
      }
    },

    // The album's own Genius page, by album search: exact title first, then another edition; this artist's only.
    async geniusAlbumAbout(albumName: string, artistName: string): Promise<GeniusAlbumAbout | null> {
      try {
        type Search = {
          response: {
            sections: { hits: { result: { id: number; name: string; artist: { name: string } | null } }[] }[];
          };
        };
        const search = (await web(`search/album?q=${q(`${albumBaseTitle(albumName)} ${artistName}`)}`)) as Search;
        const hits = pickAlbumHits(search.response?.sections?.[0]?.hits ?? [], albumName, artistName).slice(0, 2);

        type Album = {
          response: {
            album: {
              url: string;
              release_date: string | null;
              release_date_for_display: string | null;
              description_annotation: { annotations?: { body?: { dom?: GeniusDomNode } }[] } | null;
            };
          };
        };
        let fallback: GeniusAlbumAbout | null = null;
        for (const h of hits) {
          const a = ((await web(`albums/${h.result.id}`)) as Album).response?.album;
          if (!a) continue;
          const releaseDate = a.release_date ?? a.release_date_for_display ?? undefined;
          const dom = a.description_annotation?.annotations?.[0]?.body?.dom;
          // An edition's page is often blank; then the original's description stands in, with its own date and link.
          if (dom !== undefined && geniusHasText(dom)) return { description: dom, releaseDate, url: a.url };
          fallback ??= { description: null, releaseDate, url: a.url };
        }
        return fallback;
      } catch {
        return null;
      }
    },
  };
}
