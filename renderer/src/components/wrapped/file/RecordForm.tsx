import { createElement, type CSSProperties, type ReactNode } from 'react';
import { Decor, type DecorKind } from './Decor';
import styles from './file.module.css';

/**
 * A record card: cream paper. `code` is form furniture (small, light, optional); the content is the information.
 * `animate` fades the Fields in one after another (pass `active && !reducedMotion`).
 */
export function RecordCard({
  code,
  title,
  titleAs = 'h3',
  sub,
  children,
  animate = false,
  decor,
  className,
}: {
  code?: string;
  /** The card's heading in typewriter-serif, large. */
  title?: ReactNode;
  titleAs?: 'h2' | 'h3';
  sub?: ReactNode;
  children?: ReactNode;
  animate?: boolean;
  /** One or two quiet margin touches (paper clip, coffee ring...), varied from card to card. */
  decor?: DecorKind[];
  className?: string;
}) {
  return (
    <div className={`${styles.record} ${animate ? styles.animate : ''} ${className ?? ''}`}>
      {decor && <Decor kinds={decor} />}
      <div className={styles.recordBody}>
        {code && <p className={styles.code}>{code}</p>}
        {title && createElement(titleAs, { className: styles.recordTitle }, title)}
        {sub && <p className={styles.recordSub}>{sub}</p>}
        {children}
      </div>
    </div>
  );
}

/** A row of Fields (a description list): 1 to 3 columns; on a phone they stack as label-left, value-right rows. */
export function FieldGrid({
  columns = 3,
  children,
  className,
}: {
  columns?: 1 | 2 | 3;
  children: ReactNode;
  className?: string;
}) {
  return (
    <dl className={`${styles.fieldGrid} ${className ?? ''}`} style={{ '--cols': columns } as CSSProperties}>
      {children}
    </dl>
  );
}

/**
 * One piece of information: a plain-English `label` (small) and the `value` (the biggest, boldest thing).
 * `size` sets the value: xl for the headline numbers, lg for names and titles, md for a line of text.
 */
export function Field({
  label,
  value,
  size = 'lg',
  index = 0,
  className,
}: {
  label: string;
  value: ReactNode;
  size?: 'xl' | 'lg' | 'md';
  /** Order for the staggered fade-in. */
  index?: number;
  className?: string;
}) {
  return (
    <div
      className={`${styles.field} ${size === 'xl' ? styles.xl : size === 'md' ? styles.md : ''} ${className ?? ''}`}
      style={{ '--i': index } as CSSProperties}
    >
      <dt className={styles.label}>{label}</dt>
      <dd className={styles.value}>{value}</dd>
    </div>
  );
}
