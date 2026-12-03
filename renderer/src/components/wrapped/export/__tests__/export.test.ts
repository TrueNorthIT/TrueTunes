import { describe, expect, it, vi } from 'vitest';
import { fitLine, initials, wrapLines } from '../textFit';
import { WRAPPED_FILENAME, isAbort, makeWrappedFile, saveMethods } from '../saveWrapped';
import { exportSummary, type ExportDeps } from '../exportSummary';
import { drawSummary, isSafeImageSrc, type Palette } from '../renderSummaryPng';
import type { SummaryModel } from '../../cardTypes';

const model: SummaryModel = {
  year: 2026,
  name: 'Alex Example',
  queues: 1234,
  rank: 3,
  of: 40,
  topTracks: [{ title: 'Golden Hour', artist: 'Example Artist', imageUrl: null }],
  topArtists: [{ name: 'Example Artist', imageUrl: null }],
  labelTitle: 'The Night Owl',
  labelEmoji: null,
  tagline: 'Always on after hours.',
  period: 'April to November 2026',
};
const blob = new Blob(['x'], { type: 'image/png' });
const deps = (over: Partial<ExportDeps> = {}): ExportDeps => ({
  render: vi.fn().mockResolvedValue(blob),
  env: () => ({ canDownload: true, canShareFile: false }),
  download: vi.fn(),
  share: vi.fn().mockResolvedValue(true),
  ...over,
});
const measure = (t: string) => t.length * 10;
const shareEnv = () => ({ canDownload: true, canShareFile: true });

describe('filename and platform choice', () => {
  it('names the file for the year', () => {
    expect(WRAPPED_FILENAME).toBe('truetunes-wrapped-2026.png');
    const f = makeWrappedFile(blob);
    expect(f.name).toBe('truetunes-wrapped-2026.png');
    expect(f.type).toBe('image/png');
  });
  it('offers download first and share only where files can be shared', () => {
    expect(saveMethods({ canDownload: true, canShareFile: false })).toEqual(['download']);
    expect(saveMethods({ canDownload: true, canShareFile: true })).toEqual(['download', 'share']);
    expect(saveMethods({ canDownload: false, canShareFile: false })).toEqual([]);
  });
  it('treats a dismissed share sheet as not an error', () => {
    expect(isAbort(new DOMException('x', 'AbortError'))).toBe(true);
    expect(isAbort(new Error('x'))).toBe(false);
  });
  it('only trusts blob and data image sources', () => {
    expect(isSafeImageSrc('blob:http://a/1')).toBe(true);
    expect(isSafeImageSrc('data:image/png;base64,AA')).toBe(true);
    expect(isSafeImageSrc('https://i.scdn.co/x')).toBe(false);
    expect(isSafeImageSrc(null)).toBe(false);
  });
});

describe('exportSummary', () => {
  it('downloads', async () => {
    const d = deps();
    expect(await exportSummary(model, 'download', d)).toEqual({ ok: true, method: 'download' });
    expect(d.download).toHaveBeenCalledWith(blob);
  });
  it('shares, and reports a cancelled share', async () => {
    expect(await exportSummary(model, 'share', deps({ env: shareEnv }))).toEqual({ ok: true, method: 'share' });
    const c = deps({ env: shareEnv, share: vi.fn().mockResolvedValue(false) });
    expect(await exportSummary(model, 'share', c)).toEqual({ ok: true, method: 'cancelled' });
  });
  it('returns a failure instead of throwing when drawing fails', async () => {
    const d = deps({ render: vi.fn().mockRejectedValue(new Error('boom')) });
    expect((await exportSummary(model, 'download', d)).ok).toBe(false);
    expect(d.download).not.toHaveBeenCalled();
  });
  it('fails when the device cannot do the action', async () => {
    expect((await exportSummary(model, 'share', deps())).ok).toBe(false);
  });
  it('fails politely when saving throws', async () => {
    const throwing = vi.fn(() => {
      throw new Error('blocked');
    });
    expect((await exportSummary(model, 'download', deps({ download: throwing }))).ok).toBe(false);
  });
});

describe('text fitting', () => {
  it('leaves short text and cuts long text with an ellipsis', () => {
    expect(fitLine(measure, 'abc', 100)).toBe('abc');
    const cut = fitLine(measure, 'abcdefghijklmnop', 80);
    expect(cut.endsWith('…')).toBe(true);
    expect(measure(cut)).toBeLessThanOrEqual(80);
  });
  it('wraps to a line limit', () => {
    const lines = wrapLines(measure, 'one two three four five six', 80, 2);
    expect(lines).toHaveLength(2);
    expect(lines[1].endsWith('…')).toBe(true);
  });
  it('takes initials', () => expect(initials('golden hour band')).toBe('GH'));
});

describe('drawSummary', () => {
  it('draws the model onto a context without throwing, art missing', () => {
    const texts: string[] = [];
    const grad = { addColorStop: vi.fn() };
    const radial = vi.fn(() => grad);
    const ctx = new Proxy(
      {},
      {
        get: (_t, k) =>
          k === 'measureText'
            ? (t: string) => ({ width: t.length * 10 })
            : k === 'fillText'
              ? (t: string) => texts.push(t)
              : k === 'createLinearGradient'
                ? () => grad
                : k === 'createRadialGradient'
                  ? radial
                  : () => undefined,
        set: () => true,
      }
    ) as unknown as CanvasRenderingContext2D;
    const p: Palette = {
      bg: 'a',
      bg1: 'b',
      accents: [
        [200, 30, 30],
        [30, 30, 200],
      ],
      tint: '1, 2, 3',
      text: 't',
      text2: 't2',
      text2Rgb: [224, 228, 252],
      text2Alpha: 0.64,
    };
    drawSummary(ctx, model, { tracks: [null], artists: [null] }, p);
    expect(texts.some((t) => t.includes('Alex Example'))).toBe(true);
    expect(texts).toContain('April to November 2026');
    expect(texts).toContain('1,234');
    expect(texts.some((t) => t.includes('#3 of 40'))).toBe(true);
  });
});
