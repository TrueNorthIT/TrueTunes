import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { wrapped } from '../../../../test/fixtures/azure';
import { buildOfficeCards } from '../../office/buildOfficeCards';
import { buildPersonalCards } from '../../personal/buildPersonalCards';
import { ArtistRaceCard, MyQueuesByMonthCard, OfficeQueuesByMonthCard } from '../ChartCards';

const motion = { active: true, reducedMotion: true };
const months = ['2026-02', '2026-03', '2026-04'];
const points = (counts: number[]) => counts.map((queues, i) => ({ month: months[i], queues }));
const race = {
  months,
  artists: [
    { artist: 'Alpha', imageUrl: null, ranks: [1, 2, null], counts: [5, 4, 0] },
    { artist: 'Beta', imageUrl: null, ranks: [2, 1, 1], counts: [4, 5, 6] },
  ],
};
const ctx = { year: 2026, dataFrom: null, minQueues: null, seed: 's' };
const ids = (cards: { id: string }[]) => cards.map((c) => c.id).filter((id) => /queues-by-month|artist-race/.test(id));

describe('chart cards', () => {
  it('gives the office chart a table with every month and a title', () => {
    render(<OfficeQueuesByMonthCard months={points([10, 30, 20])} seed="s" {...motion} />);
    expect(screen.getByRole('img', { name: /office queues each month/i })).toBeTruthy();
    expect(screen.getByRole('table', { name: /office queues each month/i })).toBeTruthy();
    expect(screen.getByRole('row', { name: /march 30/i })).toBeTruthy();
  });
  it('gives the personal chart shares for both lines', () => {
    render(<MyQueuesByMonthCard office={points([10, 30, 20])} mine={points([1, 1, 2])} seed="s" {...motion} />);
    expect(screen.getByRole('row', { name: /april 2 50% 33%/i })).toBeTruthy();
  });
  it('writes the race as a table with gaps and names the biggest overtake', () => {
    render(<ArtistRaceCard race={race} seed="s" {...motion} />);
    expect(screen.getByRole('row', { name: /alpha #1 #2 -/i })).toBeTruthy();
    expect(
      screen.getAllByText(/biggest overtake: beta went from #2 to #1 in march, past alpha/i).length
    ).toBeGreaterThan(0);
  });
});

describe('the builders skip a chart without data', () => {
  const base = wrapped();
  const withData = { ...base.office, queuesByMonth: points([10, 30, 20]), artistRace: race } as OfficeWrapped;
  const me = { ...base.people[0], queuesByMonth: points([1, 2, 3]) } as unknown as PersonWrapped;

  it('builds all three with data', () => {
    expect(ids(buildOfficeCards(withData, ctx))).toEqual(['office-queues-by-month', 'office-artist-race']);
    expect(ids(buildPersonalCards(me, withData, ctx))).toEqual(['me-queues-by-month']);
  });
  it('skips one month, nulls and empty lists', () => {
    const one = {
      ...withData,
      queuesByMonth: points([10]),
      artistRace: { months: [months[0]], artists: race.artists },
    };
    expect(ids(buildOfficeCards(one as OfficeWrapped, ctx))).toEqual([]);
    expect(
      ids(
        buildPersonalCards({ ...me, queuesByMonth: points([1]) } as unknown as PersonWrapped, one as OfficeWrapped, ctx)
      )
    ).toEqual([]);
    const none = { ...withData, queuesByMonth: [], artistRace: null };
    expect(ids(buildOfficeCards(none as OfficeWrapped, ctx))).toEqual([]);
    expect(ids(buildPersonalCards(me, none as OfficeWrapped, ctx))).toEqual([]);
    expect(ids(buildPersonalCards(me, null, ctx))).toEqual([]);
  });
});
