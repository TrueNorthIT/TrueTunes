import styles from './decor.module.css';

/** Quiet period-office touches that sit in a paper's margins, behind the data. Decoration only: never put information in one. */
export type DecorKind = 'clip' | 'staple' | 'ring' | 'punch' | 'copy' | 'confidential' | 'reviewed' | 'blot';

const initials = 'R.K.';

function Piece({ kind }: { kind: DecorKind }) {
  switch (kind) {
    case 'clip':
      return (
        <svg className={styles.clip} viewBox="0 0 24 60" aria-hidden="true" focusable="false">
          <path
            d="M7 40 V12 a6 6 0 0 1 12 0 V46 a9 9 0 0 1 -18 0 V16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'staple':
      return <span className={styles.staple} />;
    case 'ring':
      return <span className={styles.ring} />;
    case 'punch':
      return (
        <span className={styles.punch}>
          <span />
          <span />
        </span>
      );
    case 'copy':
      return <span className={styles.mark} data-text="Copy" />;
    case 'confidential':
      return <span className={styles.mark} data-text="Confidential" />;
    case 'reviewed':
      return <span className={styles.reviewed} data-text={`Reviewed ${initials}`} />;
    case 'blot':
      return <span className={styles.blot} />;
  }
}

/**
 * The decoration layer for a paper (the paper must be `position: relative`; RecordCard and Folder are).
 * It is aria-hidden, ignores the pointer, and paints beneath the paper's content. Pass one or two kinds, varied from card to card.
 */
export function Decor({ kinds }: { kinds: DecorKind[] }) {
  return (
    <>
      {kinds.map((k) => (
        <span
          key={k}
          className={`${styles.decor} ${styles[`at${k[0].toUpperCase()}${k.slice(1)}`]}`}
          aria-hidden="true"
        >
          <Piece kind={k} />
        </span>
      ))}
    </>
  );
}
