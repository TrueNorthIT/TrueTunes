import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { parsePlaylistTracks, playlistQueryOptions, usePlaylistBrowse } from '../usePlaylistBrowse';
import { runQueryFn } from '../../test/queryFn';

vi.mock('../../lib/sonosApi', () => ({
  api: { browse: { playlist: (...args: unknown[]) => mockApiPlaylist(...args) } },
}));

const mockApiPlaylist = vi.fn();
const mockFetch = vi.mocked(window.sonos.fetch);

beforeEach(() => {
  mockFetch.mockReset();
  mockFetch.mockResolvedValue({ data: null });
});

function makeTrack(title: string, overrides: Record<string, unknown> = {}) {
  return {
    title,
    duration: 'PT3M26S',
    images: { tile1x1: `https://art/${title}.jpg` },
    resource: { id: { objectId: `obj-${title}`, serviceId: 'svc', accountId: 'acc' } },
    artists: [{ name: 'Artist One', id: 'srn:content:audio:artist:art-1#en' }],
    isExplicit: false,
    ...overrides,
  };
}

// ─── parsePlaylistTracks ──────────────────────────────────────────────────────

describe('parsePlaylistTracks', () => {
  it('returns empty array for empty data', () => {
    expect(parsePlaylistTracks({ tracks: { items: [] } })).toEqual([]);
  });

  it('parses title, ordinal, durationSeconds from tracks', () => {
    const result = parsePlaylistTracks({
      tracks: { items: [makeTrack('Song A'), makeTrack('Song B')] },
    });
    expect(result).toHaveLength(2);
    expect(result[0].title).toBe('Song A');
    expect(result[0].ordinal).toBe(1);
    expect(result[0].durationSeconds).toBe(206); // 3*60+26
    expect(result[1].ordinal).toBe(2);
  });

  it('parses ISO 8601 duration with hours', () => {
    const result = parsePlaylistTracks({
      tracks: { items: [makeTrack('Long', { duration: 'PT1H2M3S' })] },
    });
    expect(result[0].durationSeconds).toBe(3723); // 3600+120+3
  });

  it('falls back to 0 for missing duration', () => {
    const result = parsePlaylistTracks({
      tracks: { items: [makeTrack('No Dur', { duration: undefined })] },
    });
    expect(result[0].durationSeconds).toBe(0);
  });

  it('handles numeric duration', () => {
    const result = parsePlaylistTracks({
      tracks: { items: [makeTrack('Num', { duration: 180 })] },
    });
    expect(result[0].durationSeconds).toBe(180);
  });

  it('strips artistId prefix and hash from artistObjects', () => {
    const result = parsePlaylistTracks({
      tracks: { items: [makeTrack('Song')] },
    });
    expect(result[0].artistObjects?.[0].objectId).toBe('art-1');
  });

  it('collects artist names into artists array', () => {
    const result = parsePlaylistTracks({
      tracks: {
        items: [
          makeTrack('Song', {
            artists: [
              { name: 'Alpha', id: 'id-1' },
              { name: 'Beta', id: 'id-2' },
            ],
          }),
        ],
      },
    });
    expect(result[0].artists).toEqual(['Alpha', 'Beta']);
  });

  it('sets artUrl from tile1x1', () => {
    const result = parsePlaylistTracks({
      tracks: { items: [makeTrack('Song')] },
    });
    expect(result[0].artUrl).toBe('https://art/Song.jpg');
  });

  it('returns null artUrl when no images', () => {
    const result = parsePlaylistTracks({
      tracks: { items: [makeTrack('Song', { images: undefined })] },
    });
    expect(result[0].artUrl).toBeNull();
  });

  it('sets explicit flag', () => {
    const result = parsePlaylistTracks({
      tracks: { items: [makeTrack('Exp', { isExplicit: true })] },
    });
    expect(result[0].explicit).toBe(true);
  });
});

// ─── usePlaylistBrowse hook ───────────────────────────────────────────────────

function wrapper({ children }: { children: React.ReactNode }) {
  return createElement(
    QueryClientProvider,
    { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
    children
  );
}

describe('usePlaylistBrowse', () => {
  beforeEach(() => {
    mockApiPlaylist.mockReset();
  });

  it('is disabled when playlistId is undefined', () => {
    const { result } = renderHook(() => usePlaylistBrowse(undefined, 'svc', 'acc'), { wrapper });
    expect(result.current.isLoading).toBe(false);
    expect(result.current.data).toBeUndefined();
  });

  it('fetches and parses tracks when enabled', async () => {
    mockApiPlaylist.mockResolvedValue({
      error: null,
      data: { tracks: { items: [makeTrack('Fetched Song')] } },
    });
    const { result } = renderHook(() => usePlaylistBrowse('pl-1', 'svc', 'acc'), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.data?.[0]?.title).toBe('Fetched Song');
  });

  it('throws when api returns error', async () => {
    mockApiPlaylist.mockResolvedValue({ error: 'Not found', data: null });
    const { result } = renderHook(() => usePlaylistBrowse('pl-1', 'svc', 'acc'), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

// ─── Paging ───────────────────────────────────────────────────────────────────

describe('playlistQueryOptions — paging', () => {
  const page = (from: number, n: number, extra: Record<string, unknown> = {}) => ({
    data: { tracks: { items: Array.from({ length: n }, (_, i) => makeTrack(`P${from + i}`)), ...extra } },
  });
  const run = () => runQueryFn(playlistQueryOptions('pl-1', 'svc', 'acc'));

  beforeEach(() => {
    mockApiPlaylist.mockReset();
  });

  it('pages a 120-track playlist (50/50/20)', async () => {
    mockApiPlaylist
      .mockResolvedValueOnce(page(0, 50))
      .mockResolvedValueOnce(page(50, 50))
      .mockResolvedValueOnce(page(100, 20));
    const result = await run();
    expect(result).toHaveLength(120);
    expect(result[119].ordinal).toBe(120);
    expect(mockApiPlaylist).toHaveBeenCalledTimes(3);
    expect(mockApiPlaylist.mock.calls[2][1]).toMatchObject({ count: 50, offset: 100 });
  });

  it('uses a reported total', async () => {
    mockApiPlaylist
      .mockResolvedValueOnce(page(0, 50, { total: 60 }))
      .mockResolvedValueOnce(page(50, 10, { total: 60 }));
    expect(await run()).toHaveLength(60);
    expect(mockApiPlaylist).toHaveBeenCalledTimes(2);
  });

  it('keeps the tracks it has when a later page fails, throws when the first does', async () => {
    mockApiPlaylist.mockResolvedValueOnce(page(0, 50)).mockResolvedValueOnce({ error: 'boom', data: null });
    expect(await run()).toHaveLength(50);
    mockApiPlaylist.mockReset();
    mockApiPlaylist.mockResolvedValueOnce({ error: 'boom', data: null });
    await expect(run()).rejects.toThrow('boom');
  });

  it('stops at the upper bound when every page comes back full', async () => {
    mockApiPlaylist.mockImplementation(async () => page(0, 50));
    expect(await run()).toHaveLength(2000);
    expect(mockApiPlaylist).toHaveBeenCalledTimes(40);
  });
});
