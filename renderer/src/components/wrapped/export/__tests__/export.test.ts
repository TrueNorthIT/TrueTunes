import { describe, expect, it, vi } from 'vitest';
import { fitLine, initials, wrapLines } from '../textFit';
import { WRAPPED_FILENAME, isAbort, makeWrappedFile, saveMethods } from '../saveWrapped';
import { exportSummary, type ExportDeps } from '../exportSummary';
import { drawSummary, isSafeImageSrc, type Palette } from '../renderSummaryPng';
import { fileCover, fitItem, fitSize, ordinal, shareLabel, speckles } from '../fileLayout';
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

describe('file cover', () => {
  it('numbers ranks as ordinals', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 103].map(ordinal)).toEqual([
      '1st',
      '2nd',
      '3rd',
      '4th',
      '11th',
      '12th',
      '13th',
      '21st',
      '22nd',
      '103rd',
    ]);
  });

  it('wears the stamp the same way for the same label and differently for another', () => {
    expect(speckles('THE LOYALIST')).toEqual(speckles('THE LOYALIST'));
    expect(speckles('THE LOYALIST')).not.toEqual(speckles('THE NIGHT OWL'));
    expect(speckles('x').every((s) => s.x >= 0 && s.x <= 1 && s.y >= 0 && s.y <= 1)).toBe(true);
  });

  it('formats the share only when there is one', () => {
    expect(shareLabel(14.6)).toBe('15%');
    expect(shareLabel(null)).toBeNull();
    expect(shareLabel(undefined)).toBeNull();
    expect(shareLabel(Number.NaN)).toBeNull();
  });

  it('files the model', () => {
    const c = fileCover({ ...model, share: 15 });
    expect(c.tab).toBe('PERSONNEL FILE · ALEX EXAMPLE');
    expect(c.period).toBe('April to November 2026');
    expect(c.figures).toEqual([
      { value: '1,234', label: 'Songs queued' },
      { value: '15%', label: 'Office share' },
      { value: '3rd of 40', label: 'League position' },
    ]);
    expect(c.stamp).toBe('THE NIGHT OWL');
    expect(c.tracks).toEqual([{ prefix: '1. ', title: 'Golden Hour', artist: 'Example Artist' }]);
    expect(c.artists).toEqual(['1. Example Artist']);
    expect(c.filed).toBe('Filed: December 2026 · Retention: forever');
  });

  it('leaves out the share figure and the stamp when the model has none', () => {
    const c = fileCover({ ...model, labelTitle: null });
    expect(c.figures.map((f) => f.label)).toEqual(['Songs queued', 'League position']);
    expect(c.stamp).toBeNull();
  });

  it('cuts a long track title before its artist', () => {
    const m = (t: string) => t.length * 10;
    expect(fitItem(m, '1. ', 'Blue', 'Band', 300)).toBe('1. Blue — Band');
    const cut = fitItem(m, '1. ', 'A very long title that keeps going', 'Band', 200);
    expect(cut.endsWith('… — Band')).toBe(true);
    expect(m(cut)).toBeLessThanOrEqual(200);
    expect(fitItem(m, '1. ', 'T', 'An artist with a very long name indeed', 200).endsWith('…')).toBe(true);
  });

  it('shrinks a long name before cutting it', () => {
    const at = (t: string, px: number) => t.length * px * 0.5;
    expect(fitSize(at, 'Short', 700, [84, 72])).toEqual({ px: 84, text: 'Short' });
    const mid = fitSize(at, 'x'.repeat(20), 700, [84, 72, 62, 54]);
    expect(mid.px).toBe(62);
    const cut = fitSize(at, 'x'.repeat(80), 700, [84, 72, 62, 54]);
    expect(cut.px).toBe(54);
    expect(cut.text.endsWith('…')).toBe(true);
    expect(at(cut.text, cut.px)).toBeLessThanOrEqual(700);
  });
});

describe('drawSummary', () => {
  const run = (m: SummaryModel & { share?: number | null }) => {
    const texts: { t: string; font: string }[] = [];
    const state = { font: '' };
    const ctx = new Proxy(state, {
      get: (target, k) =>
        k === 'measureText'
          ? (t: string) => ({ width: t.length * 12 })
          : k === 'fillText'
            ? (t: string) => texts.push({ t, font: target.font })
            : k === 'font'
              ? target.font
              : () => ({ addColorStop: () => undefined }),
      set: (target, k, v) => {
        if (k === 'font') target.font = String(v);
        return true;
      },
    }) as unknown as CanvasRenderingContext2D;
    const p: Palette = {
      wall: 'a',
      wallDark: 'b',
      manila: 'c',
      manilaDark: 'd',
      paper: 'e',
      ink: 'f',
      mute: 'g',
      stamp: 'h',
    };
    drawSummary(ctx, m, p);
    return texts;
  };

  it('draws the file cover onto a context without throwing', () => {
    const texts = run({ ...model, share: 15 }).map((x) => x.t);
    expect(texts).toContain('PERSONNEL FILE · ALEX EXAMPLE');
    expect(texts).toContain('Alex Example');
    expect(texts).toContain('April to November 2026');
    expect(texts).toContain('1,234');
    expect(texts).toContain('15%');
    expect(texts).toContain('3rd of 40');
    expect(texts).toContain('1. Golden Hour — Example Artist');
    expect(texts).toContain('Filed: December 2026 · Retention: forever');
  });

  it('is deterministic and keeps every line within the slip and at least 24px', () => {
    const long = {
      ...model,
      name: 'A very long example name '.repeat(8),
      topTracks: [
        { title: 'An extremely long example track title '.repeat(4), artist: 'Example Artist', imageUrl: null },
      ],
    };
    const a = run(long);
    expect(run(long)).toEqual(a);
    expect(a.every((x) => x.t.length * 12 <= 900)).toBe(true);
    expect(a.every((x) => Number(/(\d+)px/.exec(x.font)?.[1]) >= 24)).toBe(true);
  });
});
