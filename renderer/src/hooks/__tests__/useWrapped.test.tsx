import { describe, it, expect, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { useMyWrapped, wrappedKeys, wrappedQueryOptions } from '../useWrapped';
import { runQueryFn } from '../../test/queryFn';
import { wrapped } from '../../test/fixtures/azure';
import { ME } from '../../test/fixtures/people';

const mockFetch = vi.mocked(window.sonos.fetchWrapped);
const mockName = vi.mocked(window.sonos.getDisplayName);

beforeEach(() => {
  vi.resetAllMocks();
});

function wrapper({ children }: { children: React.ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client: qc }, children);
}

describe('wrappedQueryOptions', () => {
  it('keys by year and asks for that year', async () => {
    expect(wrappedKeys.year(2026)).toEqual(['wrapped', 2026]);
    mockFetch.mockResolvedValueOnce(wrapped());
    const res = await runQueryFn(wrappedQueryOptions(2026));
    expect(mockFetch).toHaveBeenCalledWith(2026);
    expect(res.year).toBe(2026);
  });

  it('turns an { error } reply into a rejection', async () => {
    mockFetch.mockResolvedValueOnce({ error: 'nope' });
    await expect(runQueryFn(wrappedQueryOptions(2026))).rejects.toThrow('nope');
  });
});

describe('useMyWrapped', () => {
  it('finds the signed-in person', async () => {
    mockFetch.mockResolvedValue(wrapped());
    mockName.mockResolvedValue(ME);
    const { result } = renderHook(() => useMyWrapped(2026), { wrapper });
    await waitFor(() => expect(result.current.me?.userId).toBe(ME));
    expect(result.current.office?.totalQueues).toBeGreaterThan(0);
    expect(result.current.minQueues).toBe(10);
    expect(result.current.dataFrom).not.toBeNull();
    expect(result.current.dataTo).toBe(Date.UTC(2026, 11, 1));
  });

  it('gives me = null for someone under the threshold', async () => {
    mockFetch.mockResolvedValue(wrapped());
    mockName.mockResolvedValue('Nobody Example');
    const { result } = renderHook(() => useMyWrapped(2026), { wrapper });
    await waitFor(() => expect(result.current.office).not.toBeNull());
    expect(result.current.me).toBeNull();
  });
});
