import type { CSSProperties, ReactNode } from 'react';
import type { SummaryModel } from './cardTypes';
import { ArtThumb } from './primitives/ArtThumb';
import { CardShell } from './primitives/CardShell';
import { formatCount, ordinal } from './primitives/format';
import { staggerStyle } from './primitives/stagger';
import { useArtPalette } from './useArtPalette';
import p from './primitives/primitives.module.css';
import { SHARE_NOTE, SUMMARY_TITLE } from './wrappedCopy';
import styles from './summary.module.css';

/** The final card: the viewer's year on one poster. `download` is the slot for the export button. */
export function SummaryCard({ model, download }: { model: SummaryModel; download?: ReactNode }) {
  const wash = useArtPalette(model);
  const washStyle = { '--wash-0': wash[0], '--wash-1': wash[1], '--wash-2': wash[2] } as CSSProperties;
  return (
    <CardShell kicker={SUMMARY_TITLE.kicker} heading={SUMMARY_TITLE.heading} centered>
      <div className={`${styles.poster} ${p.pop}`} style={washStyle} data-testid="wrapped-summary">
        <p className={styles.posterKicker}>TrueTunes Wrapped {model.year}</p>
        {model.period && <p className={styles.posterPeriod}>{model.period}</p>}
        <p className={styles.posterName}>{model.name}</p>
        <p className={styles.posterStat}>
          {formatCount(model.queues)} queues <span aria-hidden="true">·</span> {ordinal(model.rank)} of {formatCount(model.of)}
        </p>
        {model.labelTitle && (
          <p className={styles.posterLabel}>
            {model.labelEmoji && <span aria-hidden="true">{model.labelEmoji} </span>}
            {model.labelTitle}
          </p>
        )}
        <div className={styles.columns}>
          {model.topTracks.length > 0 && (
            <div>
              <p className={styles.colHead}>Top tracks</p>
              <ol className={styles.mini}>
                {model.topTracks.map((t, i) => (
                  <li key={`${t.title}-${t.artist}`} className={p.stagger} style={staggerStyle(i)}>
                    <ArtThumb imageUrl={t.imageUrl} />
                    <span className={p.text}>
                      <span className={p.name}>{t.title}</span>
                      <span className={p.meta}>{t.artist}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          )}
          {model.topArtists.length > 0 && (
            <div>
              <p className={styles.colHead}>Top artists</p>
              <ol className={styles.mini}>
                {model.topArtists.map((a, i) => (
                  <li key={a.name} className={p.stagger} style={staggerStyle(i)}>
                    <ArtThumb imageUrl={a.imageUrl} round />
                    <span className={p.text}>
                      <span className={p.name}>{a.name}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
        <p className={styles.tagline}>{model.tagline}</p>
      </div>
      {download}
      <p className={p.note}>{SHARE_NOTE}</p>
    </CardShell>
  );
}
