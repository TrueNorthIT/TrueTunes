import { createElement } from 'react';
import { MyQueuesByMonthCard } from '../charts/ChartCards';
import { hasEnoughMonths } from '../charts/chartMath';
import type { CardSpec, WrappedContext } from '../cardTypes';
import { periodLabel } from '../primitives/format';
import {
  IntroducedCard,
  LabelCard,
  MonthsCard,
  NotEnoughCard,
  QueuedleCard,
  RequeuedCard,
  TopArtistsCard,
  TopTracksCard,
  TotalsCard,
  TwinCard,
} from './PersonalCards';
import styles from './personal.module.css';

/**
 * The "Your 2026" cards, in order. A card with no data is left out, not returned empty.
 * `me` null (under the threshold, or not signed in) gives exactly one "not enough queues" card.
 * The office is used only by the queues-per-month chart (its months and its line).
 */
export function buildPersonalCards(
  me: PersonWrapped | null,
  office: OfficeWrapped | null,
  ctx: WrappedContext
): CardSpec[] {
  if (!me) {
    const seed = `${ctx.seed}:me-not-enough`;
    return [
      {
        id: 'me-not-enough',
        section: 'me',
        label: 'Not enough queues yet',
        render: () => createElement(NotEnoughCard, { seed, minQueues: ctx.minQueues }),
      },
    ];
  }

  const s = (id: string) => `${ctx.seed || me.userId}:${id}`;
  const cards: CardSpec[] = [];
  const add = (id: string, label: string, render: CardSpec['render']) =>
    cards.push({ id, section: 'me', label, render });

  add('me-totals', 'Your queues, share and rank', (p) =>
    createElement(TotalsCard, { ...p, me, period: periodLabel(ctx.dataFrom, ctx.dataTo), seed: s('me-totals') })
  );
  if (me.topTracks.length > 0)
    add('me-top-tracks', 'Your top tracks', (p) =>
      createElement(TopTracksCard, { ...p, me, seed: s('me-top-tracks') })
    );
  if (me.topArtists.length > 0)
    add('me-top-artists', 'Your top artists', (p) =>
      createElement(TopArtistsCard, { ...p, me, seed: s('me-top-artists') })
    );
  const requeued = me.mostRequeued;
  if (requeued && requeued.count >= 2)
    add('me-requeued', 'Your most re-queued track', (p) =>
      createElement(RequeuedCard, { ...p, track: requeued, seed: s('me-requeued') })
    );
  if (me.introductions.length > 0)
    add('me-introduced', 'Artists you introduced', (p) =>
      createElement(IntroducedCard, { ...p, items: me.introductions, seed: s('me-introduced') })
    );
  const label = me.label;
  if (label)
    add('me-label', 'Your queuer type', (p) =>
      createElement(LabelCard, { ...p, label, variety: me.variety, seed: s('me-label') })
    );
  const months = me.months.filter((m) => m.topArtist);
  if (months.length > 0)
    add('me-months', 'Your top artist month by month', (p) =>
      createElement(MonthsCard, { ...p, months, seed: s('me-months') })
    );
  const officeMonths = office?.queuesByMonth;
  if (
    officeMonths &&
    hasEnoughMonths(officeMonths) &&
    hasEnoughMonths(me.queuesByMonth) &&
    me.queuesByMonth.some((m) => m.queues > 0)
  )
    add('me-queues-by-month', 'Your queues per month against the office', (p) =>
      createElement(
        'div',
        { className: styles.fileChart },
        createElement(MyQueuesByMonthCard, {
          ...p,
          office: officeMonths,
          mine: me.queuesByMonth,
          seed: s('me-queues-by-month'),
        })
      )
    );
  const twin = me.twin;
  if (twin && twin.sharedArtists.length > 0)
    add('me-twin', 'Your queue twin', (p) =>
      createElement(TwinCard, { ...p, twin, me: me.userId, seed: s('me-twin') })
    );
  const q = me.queuedle;
  if (q && q.games > 0)
    add('me-queuedle', 'Your Queuedle year', (p) => createElement(QueuedleCard, { ...p, q, seed: s('me-queuedle') }));
  return cards;
}
