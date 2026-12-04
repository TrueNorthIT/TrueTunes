import type { ReactElement } from 'react';
import { render as rtlRender, type RenderOptions, screen, within } from '@testing-library/react';
import { QueryWrapper } from '../../../../test/queryWrapper';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AwardCard, QuizCard, QueuedleCard, awardFigure } from '../OfficeAwards';
import { AWARDS, type AwardId } from '../../wrappedCopy';
const render = (ui: ReactElement, options?: Omit<RenderOptions, 'wrapper'>) =>
  rtlRender(ui, { wrapper: QueryWrapper, ...options });

const ids: AwardId[] = ['earworm', 'earlyBird', 'nightOwl', 'longestTrack', 'shortestTrack', 'mostExplicit'];
const track = { trackName: 'Example Song', artist: 'Example Artist', imageUrl: null, count: 12 } as RankedTrack;
const quiz: QuizQuestion = {
  track,
  answer: 'Person Example',
  choices: ['Ann Example', 'Person Example', 'Bob Example'],
};

describe('AwardCard', () => {
  it.each(ids)('shows the %s certificate with its title, winner and figure', (id) => {
    const award: PersonAward = {
      userId: 'Ann Example',
      value: id === 'mostExplicit' ? 62 : 7,
      track: id === 'earworm' ? track : null,
    };
    render(<AwardCard id={id} award={award} seed="s" active />);
    expect(screen.getByRole('heading', { name: AWARDS[id].title })).toBeInTheDocument();
    expect(screen.getByText('Employee of the Month', { exact: false })).toBeInTheDocument();
    expect(screen.getAllByText(/Ann Example/).length).toBeGreaterThan(0);
    expect(awardFigure(id, award)).toBeTruthy();
  });

  it('shows the track only when the award has one', () => {
    const { rerender } = render(
      <AwardCard id="earworm" award={{ userId: 'Ann Example', value: 3, track }} seed="s" active />
    );
    expect(screen.getByText('Example Song')).toBeInTheDocument();
    rerender(<AwardCard id="nightOwl" award={{ userId: 'Ann Example', value: 23 }} seed="s" active />);
    expect(screen.queryByText('Example Song')).not.toBeInTheDocument();
  });
});

describe('QuizCard', () => {
  it('stamps NOT QUITE on a wrong tick and reveals the answer, locally', async () => {
    render(<QuizCard id="q" question={quiz} seed="s" active />);
    const group = screen.getByRole('group', { name: 'Pick who queued it' });
    await userEvent.click(within(group).getByRole('button', { name: /Ann Example/ }));
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('NOT QUITE');
    expect(status).toHaveTextContent('Person Example');
    for (const b of within(group).getAllByRole('button')) expect(b).toBeDisabled();
    expect(window.sonos.fetch).not.toHaveBeenCalled();
  });

  it('stamps CORRECT on the right tick', async () => {
    render(<QuizCard id="q" question={quiz} seed="s" active />);
    await userEvent.click(screen.getByRole('button', { name: /Person Example/ }));
    expect(screen.getByRole('status')).toHaveTextContent('CORRECT');
  });
});

describe('QueuedleCard', () => {
  it('puts the champion on the podium', () => {
    render(
      <QueuedleCard
        q={{ games: 9, players: 3, champion: { userName: 'Ann Example', avg: 77.6, games: 8 } }}
        seed="s"
        active
        reducedMotion
      />
    );
    expect(screen.getByText('Ann Example')).toBeInTheDocument();
    expect(screen.getByText(/averaging 78 over 8 games/)).toBeInTheDocument();
  });
  it('has no podium without a champion', () => {
    render(<QueuedleCard q={{ games: 9, players: 3, champion: null }} seed="s" active reducedMotion />);
    expect(screen.queryByText(/averaging/)).not.toBeInTheDocument();
  });
});
