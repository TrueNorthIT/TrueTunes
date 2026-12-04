import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useMyWrapped } from '../../hooks/useWrapped';
import { PillButton } from '../common/PillButton';
import type { CardSpec, SummaryModel, WrappedContext } from './cardTypes';
import { DownloadButton } from './export/DownloadButton';
import { buildOfficeCards } from './office/buildOfficeCards';
import { QuizAnswers } from './office/quizAnswers';
import { buildPersonalCards } from './personal/buildPersonalCards';
import { PersonTitleCard } from './personal/PersonalCards';
import { labelInfo, personalTagline } from './personal/personalCopy';
import { pick } from './primitives/copyUtils';
import { periodLabel } from './primitives/format';
import { useReducedMotion } from './primitives/useReducedMotion';
import { NoticeCard, SectionTitleCard } from './SectionCards';
import { TakeHomeCard } from './playlists/TakeHomeCard';
import { SummaryCard } from './SummaryCard';
import { ME_TITLE } from './wrappedCopy';
import styles from './WrappedPanel.module.css';

export const WRAPPED_YEAR = 2026;

/** What the summary card and the PNG show, from the viewer's own numbers. */
export function summaryModel(me: PersonWrapped, year: number, period: string | null = null): SummaryModel {
  const label = me.label ? labelInfo(me.label) : null;
  return {
    year,
    name: me.userId,
    queues: me.queues,
    rank: me.rank,
    of: me.of,
    topTracks: me.topTracks.slice(0, 3).map((t) => ({ title: t.trackName, artist: t.artist, imageUrl: t.imageUrl })),
    topArtists: me.topArtists.slice(0, 3).map((a) => ({ name: a.artist, imageUrl: a.imageUrl })),
    labelTitle: label?.title ?? null,
    labelEmoji: label?.emoji ?? null,
    tagline: personalTagline(me.label, me.rank, me.of),
    period,
  };
}

/** The whole player's card list: office title and cards, then the personal title and cards, then the summary. */
export function buildAllCards(args: {
  office: OfficeWrapped | null;
  me: PersonWrapped | null;
  year: number;
  dataFrom: number | null;
  dataTo?: number | null;
  minQueues: number | null;
}): CardSpec[] {
  const { office, me, year, dataFrom, dataTo = null, minQueues } = args;
  const ctx: WrappedContext = { year, dataFrom, dataTo, minQueues, seed: me?.userId ?? '' };
  const officeCards = buildOfficeCards(office, ctx);
  if (!office || officeCards.length === 0) return [];
  const since = periodLabel(dataFrom, dataTo);
  const cards: CardSpec[] = [
    {
      id: 'office-title',
      section: 'office',
      label: `The office's ${year}`,
      render: ({ reducedMotion }) => (
        <SectionTitleCard
          section="office"
          year={year}
          since={since}
          seed={ctx.seed || 'office'}
          reducedMotion={reducedMotion}
        />
      ),
    },
    ...officeCards,
  ];
  if (me) {
    cards.push({
      id: 'me-title',
      section: 'me',
      label: `Your ${year}`,
      render: (p) => (
        <PersonTitleCard
          {...p}
          name={me.userId}
          year={year}
          seed={`${ctx.seed}:me-title`}
          kicker={ME_TITLE.kicker}
          heading={ME_TITLE.heading.replace('2026', String(year))}
          sub={pick(ME_TITLE.lines, ctx.seed)}
        />
      ),
    });
  }
  cards.push(...buildPersonalCards(me, office, ctx));
  if (me) {
    const model = summaryModel(me, year, since);
    cards.push({
      id: 'me-summary',
      section: 'me',
      label: 'Your year on one card',
      render: (p) => <SummaryCard model={model} active={p.active} download={<DownloadButton model={model} />} />,
    });
  }
  // The take-home playlists close the story, after the receipt. Empty ones are left out; with none, there is no card.
  const playlists = (office.playlists ?? []).filter((pl) => pl.tracks.length > 0);
  if (playlists.length > 0) {
    cards.push({
      id: 'take-home-playlists',
      section: me ? 'me' : 'office',
      label: 'Take-home playlists',
      render: (p) => <TakeHomeCard {...p} playlists={playlists} year={year} />,
    });
  }
  return cards;
}

const isInteractive = (el: EventTarget | null) =>
  el instanceof Element && !!el.closest('button, a, input, select, textarea');

/** TrueTunes Wrapped: a full-screen, tap-through story. Right/Space/Right arrow = next, left = back, Esc = leave. */
export function WrappedPanel({ year = WRAPPED_YEAR }: { year?: number }) {
  const navigate = useNavigate();
  const { office, me, minQueues, dataFrom, dataTo, isLoading, error } = useMyWrapped(year);
  const reducedMotion = useReducedMotion();
  const cards = useMemo(
    () => (isLoading || error ? [] : buildAllCards({ office, me, year, dataFrom, dataTo, minQueues })),
    [isLoading, error, office, me, year, dataFrom, dataTo, minQueues]
  );

  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState<'forward' | 'back'>('forward');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const quiz = useMemo(
    () => ({ answers, set: (id: string, c: string) => setAnswers((a) => ({ ...a, [id]: c })) }),
    [answers]
  );
  const rootRef = useRef<HTMLDivElement>(null);

  const last = cards.length - 1;
  const at = Math.min(index, Math.max(last, 0));
  const card = cards[at];

  const leave = useCallback(() => void navigate('/'), [navigate]);
  const go = useCallback(
    (delta: 1 | -1) => {
      setDir(delta > 0 ? 'forward' : 'back');
      setIndex((i) => Math.max(0, Math.min(last, Math.min(i, last) + delta)));
    },
    [last]
  );

  // Take focus on open and give it back on leaving.
  useEffect(() => {
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    rootRef.current?.focus({ preventScroll: true });
    return () => before?.focus({ preventScroll: true });
  }, []);

  // A card change unmounts the focused element (the old card or a button in it): keep focus inside the dialog.
  const cardId = card?.id;
  useEffect(() => {
    const root = rootRef.current;
    if (root && !root.contains(document.activeElement)) root.focus({ preventScroll: true });
  }, [cardId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape') leave();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === ' ' && !isInteractive(e.target)) {
        e.preventDefault();
        go(1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, leave]);

  const onStageClick = (e: MouseEvent<HTMLDivElement>) => {
    if (isInteractive(e.target) || window.getSelection()?.toString()) return;
    const rect = e.currentTarget.getBoundingClientRect();
    go(e.clientX - rect.left < rect.width * 0.3 ? -1 : 1);
  };

  const section = card?.section ?? 'office';
  let body;
  if (isLoading) body = <NoticeCard kind="loading" />;
  else if (error) body = <NoticeCard kind="error" />;
  else if (!card) body = <NoticeCard kind="empty" />;
  else body = card.render({ active: true, reducedMotion });

  // Rendered into <body> so no stacking context or transform in the app shell can put the nav, queue or player over it.
  return createPortal(
    <div
      ref={rootRef}
      className={styles.root}
      data-section={section}
      role="dialog"
      aria-modal="true"
      aria-label={`TrueTunes Wrapped ${year}`}
      tabIndex={-1}
    >
      <div key={section} className={styles.backdrop} aria-hidden="true" />
      <div className={styles.top}>
        {cards.length > 0 && (
          <ol className={styles.segments} aria-hidden="true">
            {cards.map((c, i) => (
              <li
                key={c.id}
                className={`${styles.segment} ${i < at ? styles.done : ''} ${i === at ? styles.current : ''} ${
                  i > 0 && c.section !== cards[i - 1].section ? styles.sectionGap : ''
                }`}
              />
            ))}
          </ol>
        )}
        <button type="button" className={styles.close} onClick={leave} aria-label="Leave Wrapped">
          <span aria-hidden="true">✕</span>
        </button>
      </div>

      {/* The stage takes taps; Previous/Next are the same actions for keyboards and assistive tech. */}
      <div className={styles.stage} onClick={onStageClick}>
        <button
          type="button"
          className={`${styles.nav} ${styles.prev}`}
          onClick={() => go(-1)}
          disabled={at === 0}
          aria-label="Previous card"
        >
          <span aria-hidden="true">‹</span>
        </button>
        <div
          key={card?.id ?? (isLoading ? 'loading' : 'notice')}
          className={`${styles.card} ${dir === 'back' ? styles.enterBack : styles.enterForward}`}
          role="group"
          aria-busy={isLoading}
          aria-label={card?.label ?? 'TrueTunes Wrapped'}
          tabIndex={0} // the card scrolls when it overflows, so a keyboard must be able to focus it
        >
          <QuizAnswers.Provider value={quiz}>{body}</QuizAnswers.Provider>
          {(error || (!isLoading && !card)) && (
            <div className={styles.noticeAction}>
              <PillButton variant="primary" onClick={leave}>
                Back to the music
              </PillButton>
            </div>
          )}
        </div>
        <button
          type="button"
          className={`${styles.nav} ${styles.next}`}
          onClick={() => go(1)}
          disabled={cards.length === 0 || at === last}
          aria-label="Next card"
        >
          <span aria-hidden="true">›</span>
        </button>
      </div>
      <p className={styles.srOnly} aria-live="polite" aria-atomic="true">
        {card ? `${card.label}. Card ${at + 1} of ${cards.length}.` : ''}
      </p>
      {cards.length > 0 && (
        <p className={styles.count} aria-hidden="true">
          <span>
            No. {at + 1} / {cards.length}
          </span>
        </p>
      )}
    </div>,
    document.body
  );
}
