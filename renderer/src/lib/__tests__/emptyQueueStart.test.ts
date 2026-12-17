import { describe, it, expect, vi, beforeEach } from 'vitest';
import { loadContentPayload, startEmptyQueue } from '../emptyQueueStart';

const mockFetch = vi.mocked(window.sonos.fetch);
const mockLoad = vi.mocked(window.sonos.loadContent);

const album = { id: { objectId: 'ALB1', serviceId: '284', accountId: '13' }, type: 'ALBUM' };

beforeEach(() => {
  mockFetch.mockReset();
  mockLoad.mockReset();
});

describe('loadContentPayload', () => {
  it('matches what the Sonos app sends for an empty queue', () => {
    expect(loadContentPayload(album, 'eyJu')).toEqual({
      type: 'ALBUM',
      id: { objectId: 'ALB1', accountId: 'sn_13', serviceId: '284' },
      playbackAction: 'PLAY',
      playModes: { shuffle: false },
      defaults: 'eyJu',
      queueAction: 'REPLACE',
    });
  });

  it('keeps an account id that already has its prefix, and leaves out missing defaults', () => {
    const p = loadContentPayload({ ...album, id: { ...album.id, accountId: 'sn_13' } });
    expect(p.id).toMatchObject({ accountId: 'sn_13' });
    expect(p).not.toHaveProperty('defaults');
  });
});

describe('startEmptyQueue', () => {
  it('loads the content when Sonos reports the queue empty', async () => {
    mockFetch.mockResolvedValueOnce({ data: { items: [] } });
    mockLoad.mockResolvedValueOnce({});
    expect(await startEmptyQueue(album)).toBe('started');
    expect(mockFetch).toHaveBeenCalledWith(expect.objectContaining({ operationId: 'getQueueResources' }));
    expect(mockLoad).toHaveBeenCalledWith(expect.objectContaining({ queueAction: 'REPLACE' }));
  });

  it('never replaces a queue that has something in it', async () => {
    mockFetch.mockResolvedValueOnce({ data: { items: [{ track: { name: 'Someone else' } }] } });
    expect(await startEmptyQueue(album)).toBe('notEmpty');
    expect(mockLoad).not.toHaveBeenCalled();
  });

  it('never replaces a queue it could not read', async () => {
    mockFetch.mockResolvedValueOnce({ data: null, error: 'server error' });
    expect(await startEmptyQueue(album)).toBe('notEmpty');
    mockFetch.mockRejectedValueOnce(new Error('ipc gone'));
    expect(await startEmptyQueue(album)).toBe('notEmpty');
    expect(mockLoad).not.toHaveBeenCalled();
  });

  it('reports a refused load', async () => {
    mockFetch.mockResolvedValue({ data: { items: [] } });
    mockLoad.mockResolvedValueOnce({ error: 'WS not connected' });
    expect(await startEmptyQueue(album)).toBe('failed');
    mockLoad.mockResolvedValueOnce({ _objectType: 'globalError', errorCode: 'ERROR_INVALID_PARAMETER' });
    expect(await startEmptyQueue(album)).toBe('failed');
    mockLoad.mockRejectedValueOnce(new Error('WS timeout'));
    expect(await startEmptyQueue(album)).toBe('failed');
  });
});
