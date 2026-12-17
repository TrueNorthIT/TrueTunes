import type { CardSpec, WrappedContext } from '../cardTypes';
import { periodLabel } from '../primitives/format';
import { AWARDS, OFFICE_LABELS, type AwardId } from '../wrappedCopy';
import {
  BusiestCard,
  FirstSongCard,
  IntroducedCard,
  MonthsCard,
  OfficeLabelCard,
  TopAlbumsCard,
  TopArtistsCard,
  TopTracksCard,
  TotalsCard,
} from './OfficeCards';
import { ArtistRaceCard, OfficeQueuesByMonthCard } from '../charts/ChartCards';
import { hasEnoughMonths } from '../charts/chartMath';
import { AwardCard, QueuedleCard, QuizCard } from './OfficeAwards';

const AWARD_ORDER: AwardId[] = ['earworm', 'earlyBird', 'nightOwl', 'longestTrack', 'shortestTrack', 'mostExplicit'];

/** The office section's cards, in order. A card with no data is left out. Nothing for an office with no queues. */
export function buildOfficeCards(office: OfficeWrapped | null | undefined, ctx: WrappedContext): CardSpec[] {
  if (!office || office.totalQueues <= 0) return [];
  const cards: CardSpec[] = [];
  const add = (c: CardSpec) => cards.push(c);
  const seed = ctx.seed;
  const since = periodLabel(ctx.dataFrom, ctx.dataTo);

  add({
    id: 'office-totals',
    section: 'office',
    label: 'The office in numbers',
    render: (m) => <TotalsCard office={office} since={since} seed={seed} {...m} />,
  });
  if (office.firstSong) {
    const first = office.firstSong;
    add({
      id: 'office-first-song',
      section: 'office',
      label: 'The first song of the year',
      render: (m) => <FirstSongCard first={first} seed={seed} {...m} />,
    });
  }
  if (office.topTracks.length) {
    add({
      id: 'office-top-tracks',
      section: 'office',
      label: "The office's top tracks",
      render: (m) => <TopTracksCard tracks={office.topTracks} seed={seed} {...m} />,
    });
  }
  if (office.topArtists.length) {
    add({
      id: 'office-top-artists',
      section: 'office',
      label: "The office's top artists",
      render: (m) => <TopArtistsCard artists={office.topArtists} seed={seed} {...m} />,
    });
  }
  if (office.topAlbums.length) {
    add({
      id: 'office-top-albums',
      section: 'office',
      label: "The office's top albums",
      render: () => <TopAlbumsCard albums={office.topAlbums} seed={seed} />,
    });
  }
  if (office.busiest) {
    const busiest = office.busiest;
    add({
      id: 'office-busiest',
      section: 'office',
      label: 'The busiest time of the week',
      render: (m) => <BusiestCard busiest={busiest} seed={seed} {...m} />,
    });
  }
  if (office.months.length) {
    add({
      id: 'office-months',
      section: 'office',
      label: 'Who ruled each month',
      render: () => <MonthsCard months={office.months} seed={seed} />,
    });
  }
  if (hasEnoughMonths(office.queuesByMonth) && office.queuesByMonth.some((m) => m.queues > 0)) {
    const months = office.queuesByMonth;
    add({
      id: 'office-queues-by-month',
      section: 'office',
      label: 'Queues per month',
      render: (m) => <OfficeQueuesByMonthCard months={months} seed={`${seed}qbm`} {...m} />,
    });
  }
  if (office.artistRace && office.artistRace.months.length >= 2 && office.artistRace.artists.length > 0) {
    const race = office.artistRace;
    add({
      id: 'office-artist-race',
      section: 'office',
      label: 'The artist race, month by month',
      render: (m) => <ArtistRaceCard race={race} seed={`${seed}race`} {...m} />,
    });
  }
  if (office.introductions.length) {
    add({
      id: 'office-introduced',
      section: 'office',
      label: 'Who introduced the office to what',
      render: () => <IntroducedCard intros={office.introductions} seed={seed} />,
    });
  }
  if (office.label) {
    const label = office.label;
    add({
      id: 'office-label',
      section: 'office',
      label: `The office personality: ${OFFICE_LABELS[label].title}`,
      render: (m) => <OfficeLabelCard label={label} seed={seed} {...m} />,
    });
  }
  for (const id of AWARD_ORDER) {
    const award = office.awards[id];
    if (!award) continue;
    add({
      id: `office-award-${id}`,
      section: 'office',
      label: `Award: ${AWARDS[id].title}`,
      render: (m) => <AwardCard id={id} award={award} seed={`${seed}${id}`} active={m.active} />,
    });
  }
  office.quiz.forEach((question, i) => {
    const id = `office-quiz-${i}`;
    add({
      id,
      section: 'office',
      label: `Quiz question ${i + 1}`,
      render: (m) => <QuizCard id={id} question={question} seed={seed} active={m.active} />,
    });
  });
  if (office.queuedle) {
    const q = office.queuedle;
    add({
      id: 'office-queuedle',
      section: 'office',
      label: 'The Queuedle year',
      render: (m) => <QueuedleCard q={q} seed={seed} {...m} />,
    });
  }
  return cards;
}
