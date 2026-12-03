import type { ReactNode } from 'react';
import { Plate, SplitFlap } from './retro';
import { CardShell } from './primitives/CardShell';
import { pick } from './primitives/copyUtils';
import { staggerStyle } from './primitives/stagger';
import p from './primitives/primitives.module.css';
import { EMPTY_OFFICE, ERROR_HEADING, ERROR_LINE, LOADING_LINE, ME_TITLE, OFFICE_TITLE } from './wrappedCopy';

/** The title card that opens a section. */
export function SectionTitleCard({
  section,
  year,
  since,
  seed,
  reducedMotion = false,
}: {
  section: 'office' | 'me';
  year: number;
  since: string | null;
  seed: string;
  reducedMotion?: boolean;
}) {
  const t = section === 'office' ? OFFICE_TITLE : ME_TITLE;
  return (
    <CardShell kicker={t.kicker} heading={t.heading.replace('2026', String(year))} sub={pick(t.lines, seed)} centered>
      <Plate sticker={section === 'me' ? 'After hours' : 'Hello my name is'}>
        <span className={p.pop} aria-hidden="true">
          <SplitFlap text={String(year)} size="lg" reducedMotion={reducedMotion} />
        </span>
      </Plate>
      {section === 'office' && since && (
        <p className={`${p.note} ${p.stagger}`} style={staggerStyle(1)}>
          Covering {since}: the year as far as our records go.
        </p>
      )}
    </CardShell>
  );
}

export function NoticeCard({ kind, children }: { kind: 'loading' | 'error' | 'empty'; children?: ReactNode }) {
  const text =
    kind === 'loading'
      ? { heading: LOADING_LINE, sub: undefined }
      : kind === 'error'
        ? { heading: ERROR_HEADING, sub: ERROR_LINE }
        : { heading: EMPTY_OFFICE.heading, sub: EMPTY_OFFICE.line };
  return (
    <CardShell kicker="TrueTunes Wrapped" heading={text.heading} sub={text.sub} centered>
      {children}
    </CardShell>
  );
}
