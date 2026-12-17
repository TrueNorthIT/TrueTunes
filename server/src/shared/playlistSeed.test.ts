import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_SEED_TRACKS, seedTracks } from './playlistSeed';

const track = (n: number) => ({
  uri: `track:${n}`,
  trackName: `Song ${n}`,
  artist: 'Example Artist',
  serviceId: '9',
  accountId: 'sn_1',
});

describe('seedTracks', () => {
  it('treats a missing list as no tracks', () => {
    assert.deepEqual(seedTracks(undefined, 'Ana Example', 1), { tracks: [] });
  });

  it('stamps every track with the owner and time, keeping its fields', () => {
    const r = seedTracks([track(1)], 'Ana Example', 1700);
    assert.ok('tracks' in r);
    assert.deepEqual(r.tracks[0], {
      uri: 'track:1',
      trackName: 'Song 1',
      artist: 'Example Artist',
      imageUrl: null,
      serviceId: '9',
      accountId: 'sn_1',
      addedBy: 'Ana Example',
      addedAt: 1700,
    });
  });

  it('ignores an addedBy the caller sent', () => {
    const r = seedTracks([{ ...track(1), addedBy: 'Someone Else' }], 'Ana Example', 1);
    assert.ok('tracks' in r);
    assert.equal(r.tracks[0].addedBy, 'Ana Example');
  });

  it('drops repeated uris, keeping the first', () => {
    const r = seedTracks([track(1), { ...track(1), trackName: 'Again' }, track(2)], 'Ana Example', 1);
    assert.ok('tracks' in r);
    assert.deepEqual(
      r.tracks.map((t) => t.trackName),
      ['Song 1', 'Song 2']
    );
  });

  it(`accepts ${MAX_SEED_TRACKS} tracks and refuses one more`, () => {
    const many = Array.from({ length: MAX_SEED_TRACKS + 1 }, (_, i) => track(i));
    assert.ok('tracks' in seedTracks(many.slice(0, MAX_SEED_TRACKS), 'Ana Example', 1));
    assert.ok('error' in seedTracks(many, 'Ana Example', 1));
  });

  it('refuses a non-list and a track without a uri or name', () => {
    assert.ok('error' in seedTracks('nope', 'Ana Example', 1));
    assert.ok('error' in seedTracks([{ trackName: 'No uri' }], 'Ana Example', 1));
    assert.ok('error' in seedTracks([{ uri: '', trackName: 'Empty uri' }], 'Ana Example', 1));
    assert.ok('error' in seedTracks([{ uri: 'track:1' }], 'Ana Example', 1));
  });
});
