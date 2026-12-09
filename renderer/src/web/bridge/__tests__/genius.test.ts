import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { json, text, fakeAuth, makeBridge } from './helpers';

const read = (path: string) => readFileSync(resolve(__dirname, path), 'utf8');
/** The file minus its leading comment lines. */
const body = (src: string) => src.replace(/^(\/\/.*\n|\n)+/, '');

describe('the matching rules', () => {
  it('are a copy of src/genius-match.ts', () => {
    expect(body(read('../geniusMatch.ts'))).toBe(body(read('../../../../../src/genius-match.ts')));
  });
});

describe('Genius through the gateway', () => {
  it('describes a song: the official API search, then the song, with no token of its own', async () => {
    const h = makeBridge();
    h.fake
      .on('GET', '/genius/api/search', json({ response: { hits: [{ result: { id: 42 } }] } }))
      .on('GET', '/genius/api/songs/42', json({ response: { song: { description: { dom: 'About it' } } } }));
    expect(await h.bridge.geniusDescription('Halo', 'Beyoncé')).toBe('About it');
    expect(h.fake.calls[0].query.get('q')).toBe('Halo Beyoncé');
    // the Entra token goes to the gateway; Genius's token is the gateway's to add
    expect(h.fake.calls[0].headers['authorization']).toBe('Bearer tok-1');
  });

  it('finds the artist only when the name matches, never a near miss', async () => {
    const h = makeBridge();
    const hits = [{ result: { primary_artist: { id: 1, name: 'Wiley Kat' } } }];
    h.fake.on('GET', '/genius/api/search', json({ response: { hits } }));
    expect(await h.bridge.geniusArtist('Wiley')).toBeNull();
    expect(h.fake.calls).toHaveLength(1);

    h.fake
      .on(
        'GET',
        '/genius/api/search',
        json({ response: { hits: [{ result: { primary_artist: { id: 7, name: 'Wiley' } } }] } })
      )
      .on(
        'GET',
        '/genius/api/artists/7',
        json({
          response: {
            artist: {
              description: { dom: 'Bio' },
              alternate_names: ['Eskiboy'],
              image_url: 'i',
              header_image_url: null,
              instagram_name: null,
              twitter_name: 'wiley',
              url: 'https://genius.com/artists/Wiley',
            },
          },
        })
      );
    expect(await h.bridge.geniusArtist('Wiley', 'Wearing My Rolex')).toEqual({
      description: 'Bio',
      alternateNames: ['Eskiboy'],
      imageUrl: 'i',
      headerImageUrl: null,
      instagram: null,
      twitter: 'wiley',
      url: 'https://genius.com/artists/Wiley',
    });
    expect(h.fake.calls[h.fake.calls.length - 2].query.get('q')).toBe('Wearing My Rolex Wiley');
  });

  it('takes the album year from this artist’s hit only', async () => {
    const h = makeBridge();
    h.fake.on(
      'GET',
      '/genius/api/search',
      json({
        response: {
          hits: [
            { result: { primary_artist: { name: 'Someone Else' }, release_date_components: { year: 2000 } } },
            { result: { primary_artist: { name: 'Adele' }, release_date_components: { year: 2015 } } },
          ],
        },
      })
    );
    expect(await h.bridge.geniusAlbumYear('25', 'Adele')).toBe(2015);
  });

  it('lists the artist’s albums from the web API, page by page', async () => {
    const h = makeBridge();
    h.fake
      .on(
        'GET',
        '/genius/web/search/artist',
        json({ response: { sections: [{ hits: [{ result: { id: 9, name: 'Wiley' } }] }] } })
      )
      .on('GET', '/genius/web/artists/9/albums', (call) =>
        call.query.get('page') === '1'
          ? json({ response: { albums: [{ name: 'A', release_date_components: { year: 2004 } }], next_page: 2 } })
          : json({ response: { albums: [{ name: 'B', release_date_components: null }], next_page: null } })
      );
    expect(await h.bridge.geniusArtistAlbums('Wiley')).toEqual([
      { name: 'A', year: 2004 },
      { name: 'B', year: null },
    ]);
  });

  it('finds the album’s page, falling back to a blank edition’s date and link', async () => {
    const h = makeBridge();
    h.fake
      .on(
        'GET',
        '/genius/web/search/album',
        json({
          response: {
            sections: [{ hits: [{ result: { id: 3, name: 'Royal Blood', artist: { name: 'Royal Blood' } } }] }],
          },
        })
      )
      .on(
        'GET',
        '/genius/web/albums/3',
        json({
          response: {
            album: {
              url: 'u',
              release_date: '2014-08-22',
              release_date_for_display: null,
              description_annotation: null,
            },
          },
        })
      );
    expect(await h.bridge.geniusAlbumAbout('Royal Blood (10th Anniversary Edition)', 'Royal Blood')).toEqual({
      description: null,
      releaseDate: '2014-08-22',
      url: 'u',
    });
    expect(h.fake.calls[0].query.get('q')).toBe('Royal Blood Royal Blood');
  });

  it('answers "no result" when the gateway or Genius refuses, or there is no token', async () => {
    const h = makeBridge();
    h.fake.on('GET', /^\/genius\//, () => text('', 503)).on('GET', '/genius/web/search/artist', () => text('', 502));
    expect(await h.bridge.geniusDescription('t', 'a')).toBeNull();
    expect(await h.bridge.geniusArtist('a')).toBeNull();
    expect(await h.bridge.geniusAlbumYear('al', 'a')).toBeNull();
    expect(await h.bridge.geniusArtistAlbums('a')).toEqual([]);
    expect(await h.bridge.geniusAlbumAbout('al', 'a')).toBeNull();

    const offline = makeBridge();
    offline.fake.on('GET', /^\/genius\//, () => Promise.reject(new TypeError('offline')));
    expect(await offline.bridge.geniusDescription('t', 'a')).toBeNull();

    const signedOut = makeBridge({ auth: fakeAuth({ token: null }) });
    expect(await signedOut.bridge.geniusArtistAlbums('a')).toEqual([]);
    expect(signedOut.fake.calls).toHaveLength(0);
  });
});
