import type { CSSProperties, ReactNode } from 'react';
import styles from './retro.module.css';

/** A till receipt: paper with a torn zig-zag edge that prints out (steps, translate and opacity only). */
export function Receipt({
  children,
  active = true,
  reducedMotion,
  className,
}: {
  children: ReactNode;
  active?: boolean;
  reducedMotion: boolean;
  className?: string;
}) {
  const anim = active && !reducedMotion;
  return <div className={`${styles.receipt} ${anim ? styles.receiptAnim : ''} ${className ?? ''}`}>{children}</div>;
}

export function ReceiptTitle({ children }: { children: ReactNode }) {
  return <h2 className={styles.receiptTitle}>{children}</h2>;
}

/** One printed line. `index` staggers the print when the receipt is animating. */
export function ReceiptLine({
  label,
  value,
  strong,
  leader,
  index = 0,
}: {
  label: ReactNode;
  value: ReactNode;
  strong?: boolean;
  /** A dotted leader from the label to the value, as on a till slip. */
  leader?: boolean;
  index?: number;
}) {
  return (
    <p
      className={`${styles.receiptLine} ${styles.lineAnim} ${strong ? styles.receiptStrong : ''}`}
      style={{ '--i': index } as CSSProperties}
    >
      <span>{label}</span>
      {leader && <span className={styles.receiptLeader} aria-hidden="true" />}
      <span>{value}</span>
    </p>
  );
}

export function ReceiptRule() {
  return <hr className={styles.receiptRule} />;
}

export function ReceiptNote({ children }: { children: ReactNode }) {
  return <p className={styles.receiptNote}>{children}</p>;
}

export function ReceiptBarcode() {
  return <div className={styles.receiptBarcode} aria-hidden="true" />;
}
