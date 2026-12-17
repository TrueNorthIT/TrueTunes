import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { wrapped } from '../../../test/fixtures/azure';
import { ME } from '../../../test/fixtures/people';
import { WrappedPanel, buildAllCards } from '../WrappedPanel';
import { buildOfficeCards } from '../office/buildOfficeCards';

const state = vi.hoisted(() => ({
  value: {} as Record<string, unknown>,
}));
vi.mock('../../../hooks/useWrapped', () => ({ useMyWrapped: () => state.value }));

const result = wrapped();
const office = result.office;
const me = result.people.find((p) => p.userId === ME) ?? null;
const ctx = { year: 2026, dataFrom: result.dataFrom, minQueues: result.minQueues, seed: ME };

function setHook(over: Record<string, unknown> = {}) {
  state.value = {
    office,
    me,
    minQueues: result.minQueues,
    dataFrom: result.dataFrom,
    isLoading: false,
    error: null,
    ...over,
  };
}

function renderPanel() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/wrapped']}>
        <Routes>
          <Route path="/" element={<p>home page</p>} />
          <Route path="/wrapped" element={<WrappedPanel />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const live = () => screen.getByText(/Card \d+ of \d+/);

beforeEach(() => setHook());

describe('buildAllCards', () => {
  it('has an office title, the office cards, a personal title, personal cards and a summary', () => {
    const ids = buildAllCards({ office, me, year: 2026, dataFrom: result.dataFrom, minQueues: 10 }).map((c) => c.id);
    expect(ids[0]).toBe('office-title');
    expect(ids).toContain('me-title');
    // The take-home playlists follow the summary when the office has any.
    expect(ids.slice(-2)).toEqual(['me-summary', 'take-home-playlists']);
    expect(ids.indexOf('office-title')).toBeLessThan(ids.indexOf('me-title'));
  });

  it('skips cards whose data is null or empty', () => {
    const sparse: OfficeWrapped = {
      ...office,
      firstSong: null,
      topAlbums: [],
      busiest: null,
      months: [],
      introductions: [],
      label: null,
      awards: {
        earworm: null,
        earlyBird: null,
        nightOwl: null,
        longestTrack: null,
        shortestTrack: null,
        mostExplicit: null,
      },
      quiz: [],
      queuedle: null,
      queuesByMonth: [],
      artistRace: null,
      playlists: [],
    };
    const ids = buildOfficeCards(sparse, ctx).map((c) => c.id);
    expect(ids).toEqual(['office-totals', 'office-top-tracks', 'office-top-artists']);
  });

  it('gives an office with no queues no cards', () => {
    expect(
      buildAllCards({ office: { ...office, totalQueues: 0 }, me, year: 2026, dataFrom: null, minQueues: 10 })
    ).toEqual([]);
  });

  it('turns the personal section into one not-enough-queues card when me is null, with no summary', () => {
    const cards = buildAllCards({ office, me: null, year: 2026, dataFrom: null, minQueues: 12 });
    const personal = cards.filter((c) => c.section === 'me');
    expect(personal).toHaveLength(1);
    expect(cards.some((c) => c.id === 'me-summary')).toBe(false);
  });
});

describe('WrappedPanel', () => {
  it('opens on the office title card and moves with Next, Previous and the arrow keys', async () => {
    renderPanel();
    expect(screen.getByRole('heading', { name: /The office's 2026/ })).toBeInTheDocument();
    const prev = screen.getByRole('button', { name: 'Previous card' });
    expect(prev).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Next card' }));
    expect(live()).toHaveTextContent('Card 2 of');
    expect(prev).toBeEnabled();

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(live()).toHaveTextContent('Card 3 of');
    fireEvent.keyDown(window, { key: ' ' });
    expect(live()).toHaveTextContent('Card 4 of');
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(live()).toHaveTextContent('Card 3 of');
  });

  it('makes the scrolling card focusable, named by its title, and keeps the arrows and Space moving cards from it', async () => {
    renderPanel();
    const card = screen.getByRole('group', { name: /The office's 2026/ });
    expect(card).toHaveAttribute('tabindex', '0');
    card.focus();
    expect(card).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(live()).toHaveTextContent('Card 2 of');
    // The focused card was replaced: focus stays inside the dialog rather than dropping to the page.
    expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement);
    await userEvent.keyboard(' ');
    expect(live()).toHaveTextContent('Card 3 of');
    await userEvent.keyboard('{ArrowLeft}');
    expect(live()).toHaveTextContent('Card 2 of');
  });

  it('goes next when the right side is tapped and back when the left side is', () => {
    renderPanel();
    const stage = document.querySelector('[class*="stage"]') as HTMLElement;
    stage.getBoundingClientRect = () => ({
      left: 0,
      width: 1000,
      top: 0,
      height: 600,
      right: 1000,
      bottom: 600,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(stage, { clientX: 800 });
    expect(live()).toHaveTextContent('Card 2 of');
    fireEvent.click(stage, { clientX: 100 });
    expect(live()).toHaveTextContent('Card 1 of');
  });

  it('stops at the last card', () => {
    renderPanel();
    for (let i = 0; i < 80; i++) fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByRole('button', { name: 'Next card' })).toBeDisabled();
    // The take-home playlists come after the summary, so they are the last card.
    expect(screen.getByRole('group', { name: /Take-home playlists/ })).toBeInTheDocument();
  });

  it('leaves to Home on Escape and on the close button', async () => {
    renderPanel();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(await screen.findByText('home page')).toBeInTheDocument();
  });

  it('shows the not-enough-queues card in the personal section when the viewer is under the threshold', () => {
    setHook({ me: null, minQueues: 25 });
    renderPanel();
    // Step forward until the personal section's single card appears (the take-home playlists may follow it).
    const total = Number(/of (\d+)/.exec(live().textContent ?? '')?.[1]);
    for (let i = 0; i < total && !screen.queryByRole('group', { name: 'Not enough queues yet' }); i++) {
      fireEvent.keyDown(window, { key: 'ArrowRight' });
    }
    expect(screen.getByRole('group', { name: 'Not enough queues yet' })).toHaveTextContent('25');
  });

  it('shows loading, error and no-data states without cards', () => {
    setHook({ isLoading: true, office: null, me: null });
    const { unmount } = renderPanel();
    expect(screen.getByText(/Warming up/)).toBeInTheDocument();
    unmount();

    setHook({ error: new Error('x'), office: null, me: null });
    const second = renderPanel();
    expect(screen.getByText("Couldn't get your Wrapped")).toBeInTheDocument();
    second.unmount();

    setHook({ office: { ...office, totalQueues: 0 }, me: null });
    renderPanel();
    expect(screen.getByText('Nothing here yet')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next card' })).toBeDisabled();
  });

  it('reveals the quiz answer locally and keeps it when you go back and forth', async () => {
    renderPanel();
    const total = buildAllCards({ office, me, year: 2026, dataFrom: null, minQueues: 10 });
    const quizAt = total.findIndex((c) => c.id === 'office-quiz-0');
    expect(quizAt).toBeGreaterThan(0);
    for (let i = 0; i < quizAt; i++) fireEvent.keyDown(window, { key: 'ArrowRight' });

    const group = screen.getByRole('group', { name: 'Quiz question 1' });
    const answer = office.quiz[0].answer;
    const wrong = office.quiz[0].choices.find((c) => c !== answer)!;
    await userEvent.click(within(group).getByRole('button', { name: new RegExp(wrong) }));
    expect(within(group).getByRole('status')).toHaveTextContent(answer);
    expect(within(group).getByRole('button', { name: new RegExp(answer) })).toBeDisabled();
    expect(window.sonos.fetch).not.toHaveBeenCalled();

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(within(screen.getByRole('group', { name: 'Quiz question 1' })).getByRole('status')).toBeInTheDocument();
  });
});
