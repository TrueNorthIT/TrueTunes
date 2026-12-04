import type { ReactElement } from 'react';
import { act, render as rtlRender, type RenderOptions, screen, fireEvent } from '@testing-library/react';
import { QueryWrapper } from '../../../../test/queryWrapper';
import { describe, expect, it, vi } from 'vitest';
import { SummaryCard } from '../../SummaryCard';
import { PersonTitleCard } from '../PersonalCards';
import { summaryModel } from '../../WrappedPanel';
import { wrapped } from '../../../../test/fixtures/azure';
import type { WrappedContext } from '../../cardTypes';
import { ordinal, percentLabel } from '../../primitives/format';
import { buildPersonalCards } from '../buildPersonalCards';
import { rankLabel, bestDateLabel } from '../personalFormat';
import { notEnoughCopy, totalsSub, labelBlurb } from '../personalCopy';
const render = (ui: ReactElement, options?: Omit<RenderOptions, 'wrapper'>) =>
  rtlRender(ui, { wrapper: QueryWrapper, ...options });

const data = wrapped();
const base = data.people[0];
const ctx: WrappedContext = {
  year: 2026,
  dataFrom: Date.parse('2026-04-14T09:00:00Z'),
  dataTo: Date.parse('2026-12-01T00:00:00Z'),
  minQueues: 10,
  seed: base.userId,
};
const ids = (me: PersonWrapped | null) => buildPersonalCards(me, data.office, ctx).map((c) => c.id);
const full: PersonWrapped = {
  ...base,
  mostRequeued: base.topTracks[0],
  label: 'explorer',
  twin: { userId: 'Priya Shah', sharedArtists: ['A', 'B', 'C'] },
  queuedle: { games: 3, avg: 70, best: 90, bestDate: '2026-03-12', rank: 2 },
};

describe('buildPersonalCards', () => {
  it('returns every card in order when all data is present', () => {
    expect(ids(full)).toEqual([
      'me-totals',
      'me-top-tracks',
      'me-top-artists',
      'me-requeued',
      'me-introduced',
      'me-label',
      'me-months',
      'me-queues-by-month',
      'me-twin',
      'me-queuedle',
    ]);
  });

  it('skips cards with null or empty data', () => {
    const sparse: PersonWrapped = {
      ...full,
      topTracks: [],
      topArtists: [],
      mostRequeued: null,
      introductions: [],
      label: null,
      months: [],
      twin: null,
      queuedle: null,
      queuesByMonth: [],
    };
    expect(ids(sparse)).toEqual(['me-totals']);
  });

  it('skips a twin with no shared artists, a month with no artist, a re-queue of one and unplayed Queuedle', () => {
    const me: PersonWrapped = {
      ...full,
      twin: { userId: 'x', sharedArtists: [] },
      months: [{ month: '2026-03', queues: 4, topArtist: null }],
      mostRequeued: { ...base.topTracks[0], count: 1 },
      queuedle: { games: 0, avg: 0, best: 0, bestDate: '2026-01-01', rank: null },
    };
    const got = ids(me);
    for (const id of ['me-twin', 'me-months', 'me-requeued', 'me-queuedle']) expect(got).not.toContain(id);
  });

  it('gives exactly one not-enough card when me is null, with the threshold in the copy', () => {
    const cards = buildPersonalCards(null, data.office, ctx);
    expect(cards.map((c) => c.id)).toEqual(['me-not-enough']);
    render(<>{cards[0].render({ active: true, reducedMotion: true })}</>);
    expect(screen.getByText('Not enough queues yet')).toBeInTheDocument();
    expect(screen.getByText(/10 queues/)).toBeInTheDocument();
  });

  it('says something sensible when the threshold is unknown', () => {
    expect(notEnoughCopy('s', null).sub).toMatch(/a few more queues/i);
  });

  it('marks every card as the me section with a label', () => {
    for (const c of buildPersonalCards(full, data.office, ctx)) {
      expect(c.section).toBe('me');
      expect(c.label).not.toBe('');
    }
  });

  it('renders totals with rank and share formatted', () => {
    const me = { ...full, queues: 412, rank: 3, of: 41, share: 0.043 };
    const spec = buildPersonalCards(me, data.office, ctx)[0];
    render(<>{spec.render({ active: true, reducedMotion: true })}</>);
    expect(screen.getByText('3rd of 41')).toBeInTheDocument();
    expect(screen.getByText('4%')).toBeInTheDocument();
    expect(screen.getAllByText('412').length).toBeGreaterThan(0);
  });

  it('states the period the data covers', () => {
    const spec = buildPersonalCards(full, data.office, ctx)[0];
    render(<>{spec.render({ active: true, reducedMotion: true })}</>);
    expect(screen.getByText(/Covers April to November 2026/)).toBeInTheDocument();
  });

  it('shows "under 1%" for a near-zero share', () => {
    const spec = buildPersonalCards({ ...full, share: 0.0004 }, data.office, ctx)[0];
    render(<>{spec.render({ active: true, reducedMotion: true })}</>);
    expect(screen.getByText('under 1%')).toBeInTheDocument();
  });

  it('starts the label card revealed under reduced motion, and face-down otherwise until tapped', () => {
    const spec = buildPersonalCards(full, data.office, ctx).find((c) => c.id === 'me-label');
    if (!spec) throw new Error('label card missing');
    const { unmount } = render(<>{spec.render({ active: false, reducedMotion: true })}</>);
    expect(screen.getByText('The Explorer')).toBeInTheDocument();
    unmount();
    render(<>{spec.render({ active: false, reducedMotion: false })}</>);
    expect(screen.queryByText('The Explorer')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /tap to reveal/i }));
    expect(screen.getByText('The Explorer')).toBeInTheDocument();
  });
});

describe('after-hours props', () => {
  it('opens the label memo by itself after a couple of seconds, with the HR stamp', () => {
    vi.useFakeTimers();
    const spec = buildPersonalCards(full, data.office, ctx).find((c) => c.id === 'me-label');
    if (!spec) throw new Error('label card missing');
    render(<>{spec.render({ active: true, reducedMotion: false })}</>);
    expect(screen.queryByText('The Explorer')).toBeNull();
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByText('The Explorer')).toBeInTheDocument();
    expect(screen.getByText(/hr approved/i)).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('shows the lanyard badge with the person name and their avatar (initial when there is no picture)', () => {
    const { container } = render(
      <PersonTitleCard
        name="Priya Shah"
        year={2026}
        seed="s"
        active
        reducedMotion
        kicker="Now it gets personal"
        heading="Your 2026"
        sub="Right."
      />
    );
    expect(screen.getByRole('heading', { name: 'Your 2026' })).toBeInTheDocument();
    expect(screen.getByText('Priya Shah')).toBeInTheDocument();
    expect(container.querySelector('[style*="--initial"]')).not.toBeNull();
  });

  it('prints the summary as a till receipt', () => {
    const model = summaryModel(
      { ...full, userId: 'Priya Shah', queues: 412, rank: 3, of: 41 },
      2026,
      'April to November 2026'
    );
    render(<SummaryCard model={model} download={<button type="button">Download</button>} />);
    const r = screen.getByTestId('wrapped-summary');
    expect(r).toHaveTextContent('TRUETUNES WRAPPED 2026');
    expect(r).toHaveTextContent('CASHIER: PRIYA SHAH');
    expect(r).toHaveTextContent('3rd of 41');
    expect(r).toHaveTextContent('TOP TRACKS');
    expect(r).toHaveTextContent('Printed on recycled tunes');
    expect(screen.getByRole('button', { name: 'Download' })).toBeInTheDocument();
  });

  it('puts the probation notice on the not-enough card', () => {
    const cards = buildPersonalCards(null, data.office, ctx);
    render(<>{cards[0].render({ active: true, reducedMotion: true })}</>);
    expect(screen.getAllByText(/probation/i).length).toBeGreaterThan(0);
  });
});

describe('formatting and copy helpers', () => {
  it('formats rank labels', () => {
    expect(rankLabel(1, 41)).toBe('1st of 41');
    expect(rankLabel(2, 41)).toBe('2nd of 41');
    expect(rankLabel(11, 41)).toBe('11th of 41');
    expect(rankLabel(22, 41)).toBe('22nd of 41');
    expect(ordinal(113)).toBe('113th');
  });
  it('formats share', () => {
    expect(percentLabel(0.043)).toBe('4%');
    expect(percentLabel(0.004)).toBe('under 1%');
    expect(percentLabel(0.31)).toBe('31%');
  });
  it('formats the best Queuedle date', () => {
    expect(bestDateLabel('2026-03-12')).toBe('12 March');
    expect(bestDateLabel('2026-11-02')).toBe('2 November');
  });
  it('picks the same copy variant for the same seed, and varies across seeds', () => {
    expect(totalsSub('a:me-totals', 5, 20)).toBe(totalsSub('a:me-totals', 5, 20));
    const seen = new Set(Array.from({ length: 40 }, (_, i) => labelBlurb('loyalist', `user${i}`)));
    expect(seen.size).toBeGreaterThan(1);
  });
  it('handles rank one and last place differently', () => {
    const first = new Set(Array.from({ length: 30 }, (_, i) => totalsSub(`u${i}`, 1, 10)));
    const last = new Set(Array.from({ length: 30 }, (_, i) => totalsSub(`u${i}`, 10, 10)));
    for (const l of last) expect(first.has(l)).toBe(false);
  });
});
