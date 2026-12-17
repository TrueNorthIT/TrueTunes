import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TakeHomeCard } from '../playlists/TakeHomeCard';
import { resetTakeHomeMemory } from '../playlists/useTakeHome';
import { QueueActionsProvider } from '../../../hooks/useQueueActions';
import { ALL_THREE, EMPTY_DISCOVERIES, TOP_100, YEAR_IN_12 } from '../playlists/takeHomeFixtures';

vi.mock('../../../hooks/useDisplayName', () => ({ useDisplayName: () => 'Wren Example' }));

const addToQueue = vi.fn(async () => {});
let qc: QueryClient;

function renderCard(playlists = ALL_THREE) {
  qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <QueueActionsProvider value={{ addToQueue, queueNext: async () => {} }}>
          <TakeHomeCard active reducedMotion playlists={playlists} year={2026} />
        </QueueActionsProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const createPlaylist = () => vi.mocked(window.sonos.createPlaylist);

beforeEach(() => {
  resetTakeHomeMemory();
  addToQueue.mockClear();
  createPlaylist().mockReset();
});

describe('take-home playlists card', () => {
  it('shows each playlist with its count and skips an empty one', () => {
    renderCard([TOP_100, YEAR_IN_12, EMPTY_DISCOVERIES]);
    expect(screen.getByRole('heading', { name: 'Office Top 100 of 2026' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'The year in 12 songs' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Office discoveries' })).toBeNull();
    expect(screen.getByText(/100 tracks/)).toBeTruthy();
  });

  it('saves once, with the right name and tracks, then links to the playlist', async () => {
    createPlaylist().mockResolvedValue({ id: 'pl-new' } as PlaylistDoc);
    renderCard([YEAR_IN_12]);
    const user = userEvent.setup();
    const btn = screen.getByRole('button', { name: 'Save playlist: The year in 12 songs' });
    await user.dblClick(btn);
    await waitFor(() =>
      expect(screen.getByRole('link', { name: /Open playlist/ }).getAttribute('href')).toBe('/playlist/pl-new')
    );
    expect(createPlaylist()).toHaveBeenCalledTimes(1);
    const [name, isPublic, tracks] = createPlaylist().mock.calls[0];
    expect(name).toBe('Wrapped 2026 · The year in 12 songs');
    expect(isPublic).toBe(false);
    expect(tracks).toHaveLength(12);
    expect(tracks?.[0]).toMatchObject({ uri: YEAR_IN_12.tracks[0].uri, serviceId: YEAR_IN_12.tracks[0].serviceId });
    expect(screen.getByRole('button', { name: 'Saved: The year in 12 songs' }).hasAttribute('disabled')).toBe(true);
  });

  it('invalidates the owned playlists query through the key factory', async () => {
    createPlaylist().mockResolvedValue({ id: 'pl-new' } as PlaylistDoc);
    renderCard([YEAR_IN_12]);
    const spy = vi.spyOn(qc, 'invalidateQueries');
    await userEvent.setup().click(screen.getByRole('button', { name: /Save playlist/ }));
    await waitFor(() => expect(spy).toHaveBeenCalledWith({ queryKey: ['playlists', 'owned', 'Wren Example'] }));
  });

  it('shows the error when saving fails and allows a retry', async () => {
    createPlaylist().mockRejectedValueOnce(new Error('Name too long'));
    renderCard([YEAR_IN_12]);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /Save playlist/ }));
    await waitFor(() => expect(screen.getByText('Could not save: Name too long')).toBeTruthy());
    createPlaylist().mockResolvedValueOnce({ id: 'pl-2' } as PlaylistDoc);
    await user.click(screen.getByRole('button', { name: /Save playlist/ }));
    await waitFor(() => expect(screen.getByRole('link', { name: /Open playlist/ })).toBeTruthy());
  });

  it('asks before queueing and adds nothing until confirmed', async () => {
    renderCard([YEAR_IN_12]);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /Queue for the office/ }));
    expect(screen.getByText(/Add 12 tracks to the office queue\?/)).toBeTruthy();
    expect(addToQueue).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(addToQueue).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: /Queue for the office/ }));
    await user.click(screen.getByRole('button', { name: 'Yes, add 12' }));
    await waitFor(() => expect(screen.getByText('Added 12 tracks to the office queue.')).toBeTruthy());
    expect(addToQueue).toHaveBeenCalledTimes(12);
    expect(addToQueue.mock.calls[0]).toEqual([
      expect.objectContaining({ type: 'TRACK', id: expect.objectContaining({ objectId: YEAR_IN_12.tracks[0].uri }) }),
      -1,
    ]);
  });

  it('shows the error when queueing throws', async () => {
    addToQueue.mockRejectedValueOnce(new Error('Queue is full'));
    renderCard([YEAR_IN_12]);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /Queue for the office/ }));
    await user.click(screen.getByRole('button', { name: /Yes, add/ }));
    await waitFor(() => expect(screen.getByText('Could not queue: Queue is full')).toBeTruthy());
  });
});
