import type { ReactNode } from 'react';
import type { SummaryModel } from './cardTypes';
import { ordinal } from './export/receiptLayout';
import { CardShell } from './primitives/CardShell';
import { useReducedMotion } from './primitives/useReducedMotion';
import p from './primitives/primitives.module.css';
import { Receipt, ReceiptBarcode, ReceiptLine, ReceiptNote, ReceiptRule, ReceiptTitle } from './retro';
import { SHARE_NOTE, SUMMARY_TITLE } from './wrappedCopy';
import styles from './summary.module.css';

/**
 * The final card: the viewer's year as a printed till receipt, the same lines the downloaded PNG prints.
 * `download` is the slot for the export button, which sits under the receipt.
 */
export function SummaryCard({
  model,
  download,
  active = true,
}: {
  model: SummaryModel;
  download?: ReactNode;
  active?: boolean;
}) {
  const reducedMotion = useReducedMotion();
  const tracks = model.topTracks.slice(0, 3);
  const artists = model.topArtists.slice(0, 3);
  let n = 0;
  const next = () => n++;
  return (
    <CardShell kicker={SUMMARY_TITLE.kicker} heading={SUMMARY_TITLE.heading} centered>
      <div className={styles.wrap} data-testid="wrapped-summary">
        <Receipt active={active} reducedMotion={reducedMotion}>
          <ReceiptTitle>TRUETUNES WRAPPED {model.year}</ReceiptTitle>
          {model.period && <ReceiptNote>{model.period}</ReceiptNote>}
          <ReceiptNote>CASHIER: {model.name.toUpperCase()}</ReceiptNote>
          <ReceiptRule />
          <ReceiptLine index={next()} label="QUEUES" value={model.queues.toLocaleString('en-GB')} />
          <ReceiptLine
            index={next()}
            label="RANK"
            value={`${ordinal(model.rank)} of ${model.of.toLocaleString('en-GB')}`}
          />
          {model.labelTitle && <ReceiptLine index={next()} label="LABEL" value={model.labelTitle} />}
          {tracks.length > 0 && (
            <>
              <ReceiptRule />
              <ReceiptLine index={next()} label="TOP TRACKS" value="" strong />
              {tracks.map((t, i) => (
                <ReceiptLine
                  key={`${t.title}-${t.artist}`}
                  index={next()}
                  label={
                    <span className={styles.item}>
                      <span className={styles.itemName}>
                        {i + 1}. {t.title}
                      </span>
                      <span className={styles.itemSub}>{t.artist}</span>
                    </span>
                  }
                  value=""
                />
              ))}
            </>
          )}
          {artists.length > 0 && (
            <>
              <ReceiptLine index={next()} label="TOP ARTISTS" value="" strong />
              {artists.map((a, i) => (
                <ReceiptLine
                  key={a.name}
                  index={next()}
                  label={
                    <span className={styles.itemName}>
                      {i + 1}. {a.name}
                    </span>
                  }
                  value=""
                />
              ))}
            </>
          )}
          <ReceiptRule />
          <ReceiptLine index={next()} label="TOTAL" value={model.tagline} strong />
          <ReceiptBarcode />
          <ReceiptNote>Printed on recycled tunes</ReceiptNote>
          <ReceiptNote>No refunds</ReceiptNote>
        </Receipt>
        {download}
        <p className={p.note}>{SHARE_NOTE}</p>
      </div>
    </CardShell>
  );
}
