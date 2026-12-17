import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { QueryWrapper } from '../../../test/queryWrapper';
import type { SummaryModel } from '../cardTypes';
import { PersonnelTitleCard } from '../file/PersonnelTitleCard';
import { SummaryCard } from '../SummaryCard';

const model: SummaryModel = {
  year: 2026,
  name: 'Priya Example',
  queues: 1284,
  share: 14.2,
  rank: 3,
  of: 41,
  topTracks: [{ title: 'Midnight City', artist: 'M83', imageUrl: null }],
  topArtists: [{ name: 'M83', imageUrl: null }],
  labelTitle: 'The Explorer',
  labelEmoji: null,
  tagline: 'Always one more song.',
  period: 'April to November 2026',
};

describe('personnel file cards', () => {
  it('shows the closed file with the figures, lists, stamp and filing line', () => {
    render(<SummaryCard model={model} download={<button type="button">Download</button>} />, { wrapper: QueryWrapper });
    const r = screen.getByTestId('wrapped-summary');
    expect(r).toHaveTextContent('Priya Example');
    expect(r).toHaveTextContent('1,284');
    expect(r).toHaveTextContent('14%');
    expect(r).toHaveTextContent('3rd of 41');
    expect(r).toHaveTextContent('1. Midnight City — M83');
    expect(r).toHaveTextContent('1. M83');
    expect(r).toHaveTextContent('The Explorer');
    expect(r).toHaveTextContent('Filed: December 2026 · Retention: forever');
    expect(screen.getByRole('button', { name: 'Download' })).toBeInTheDocument();
  });

  it('leaves out the share and the stamp when they are unknown', () => {
    render(<SummaryCard model={{ ...model, share: null, labelTitle: null }} />, { wrapper: QueryWrapper });
    expect(screen.queryByText('Share of the office')).toBeNull();
    expect(screen.queryByText('The Explorer')).toBeNull();
  });

  it('opens the folder with the name, the status line and the period', () => {
    render(
      <PersonnelTitleCard name="Priya Example" year={2026} period="April to November 2026" active reducedMotion />,
      {
        wrapper: QueryWrapper,
      }
    );
    expect(screen.getByRole('heading', { name: 'Priya Example' })).toBeInTheDocument();
    expect(screen.getByText('Your 2026')).toBeInTheDocument();
    expect(screen.getByText(/Department: Office Speakers/)).toBeInTheDocument();
    expect(screen.getByText('April to November 2026')).toBeInTheDocument();
  });
});
