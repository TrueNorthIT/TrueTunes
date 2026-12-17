import type { ReactNode } from 'react';
import type { SummaryModel } from './cardTypes';
import { ITEM_SEP, ordinal } from './export/fileLayout';
import { filedLine } from './file/fileCopy';
import { Decor } from './file/Decor';
import { Field, FieldGrid } from './file/RecordForm';
import { FileStamp } from './file/FileStamp';
import { Folder } from './file/Folder';
import { PersonAvatar } from './primitives/PersonAvatar';
import { percentLabel } from './primitives/format';
import { useReducedMotion } from './primitives/useReducedMotion';
import p from './primitives/primitives.module.css';
import { SHARE_NOTE } from './wrappedCopy';
import styles from './summary.module.css';

/** One item on one line, cut with an ellipsis rather than wrapped (the PNG does the same). */
function Lines({ label, items }: { label: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div className={styles.list}>
      <h3 className={styles.listLabel}>{label}</h3>
      <ol className={styles.items}>
        {items.map((text) => (
          <li key={text} className={styles.item} title={text}>
            {text}
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * The final card: the viewer's year as the closed personnel file, the same content the downloaded PNG draws.
 * `download` is the slot for the export button, which sits under the file.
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
  const tracks = model.topTracks.slice(0, 3).map((t, i) => `${i + 1}. ${t.title}${ITEM_SEP}${t.artist}`);
  const artists = model.topArtists.slice(0, 3).map((a, i) => `${i + 1}. ${a.name}`);
  const hasShare = model.share != null;
  return (
    <div className={styles.wrap} data-testid="wrapped-summary">
      <Folder tab={`Personnel file · ${model.year}`} className={styles.folder} decor={['clip']}>
        <div className={styles.slip}>
          <Decor kinds={['ring', 'reviewed']} />
          <div className={styles.slipBody}>
            <div className={styles.head}>
              <PersonAvatar name={model.name} className={styles.avatar} />
              <div className={styles.who}>
                <h2 className={styles.name}>{model.name}</h2>
                {model.period && <p className={styles.period}>{model.period}</p>}
              </div>
              {model.labelTitle && (
                <FileStamp animate={active && !reducedMotion} tilt={6} className={styles.stamp}>
                  {model.labelTitle}
                </FileStamp>
              )}
            </div>
            <FieldGrid columns={hasShare ? 3 : 2} className={styles.figures}>
              <Field size="xl" label="Songs queued" value={model.queues.toLocaleString('en-GB')} />
              {hasShare && <Field size="xl" label="Share of the office" value={percentLabel(model.share! / 100)} />}
              <Field
                size="xl"
                label="League position"
                value={`${ordinal(model.rank)} of ${model.of.toLocaleString('en-GB')}`}
              />
            </FieldGrid>
            <div className={styles.cols}>
              <Lines label="Top tracks" items={tracks} />
              <Lines label="Top artists" items={artists} />
            </div>
            <p className={styles.tagline}>“{model.tagline}”</p>
            <p className={styles.filed}>{filedLine(model.year)}</p>
          </div>
        </div>
      </Folder>
      {download}
      <p className={p.note}>{SHARE_NOTE}</p>
    </div>
  );
}
