import type { ReactNode } from 'react';
import type { SummaryModel } from './cardTypes';
import { ITEM_SEP, ordinal } from './export/receiptLayout';
import { CardShell } from './primitives/CardShell';
import { useReducedMotion } from './primitives/useReducedMotion';
import p from './primitives/primitives.module.css';
import { Receipt, ReceiptBarcode, ReceiptLine, ReceiptNote, ReceiptRule, ReceiptTitle } from './retro';
import { SHARE_NOTE, SUMMARY_TITLE } from './wrappedCopy';
import styles from './summary.module.css';

/** One item on one line, cut with an ellipsis rather than wrapped (the PNG does the same). */
function ItemText({ text }: { text: string }) {
  return (
    <span className={styles.item} title={text}>
      {text}
    </span>
  );
}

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
          <ReceiptLine index={next()} leader label="QUEUES" value={model.queues.toLocaleString('en-GB')} />
          <ReceiptLine
            index={next()}
            leader
            label="RANK"
            value={`${ordinal(model.rank)} of ${model.of.toLocaleString('en-GB')}`}
          />
          {model.labelTitle && <ReceiptLine index={next()} leader label="LABEL" value={model.labelTitle} />}
          {tracks.length > 0 && (
            <>
              <ReceiptRule />
              <ReceiptLine index={next()} label="TOP TRACKS" value="" strong />
              {tracks.map((t, i) => (
                <ReceiptLine
                  key={`${t.title}-${t.artist}`}
                  index={next()}
                  label={<ItemText text={`${i + 1}. ${t.title}${ITEM_SEP}${t.artist}`} />}
                  value=""
                />
              ))}
            </>
          )}
          {artists.length > 0 && (
            <>
              <ReceiptLine index={next()} label="TOP ARTISTS" value="" strong />
              {artists.map((a, i) => (
                <ReceiptLine key={a.name} index={next()} label={<ItemText text={`${i + 1}. ${a.name}`} />} value="" />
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
