import type { ButtonHTMLAttributes } from 'react';
import styles from './PillButton.module.css';

interface Props extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
  /** primary: the room inverted (one per view). ghost: tonal, for secondary actions. danger: tonal red, for destructive ones. */
  variant?: 'primary' | 'ghost' | 'danger';
  /** M3 press morph: corners shrink toward --shape-sm while pressed and spring back. Off by default. */
  morph?: boolean;
  className?: string;
}

/** The system's labelled button: a full pill, sentence case. Sized in em, so it follows the page scale. */
export function PillButton({ variant = 'ghost', morph, className, type = 'button', ...rest }: Props) {
  return (
    <button
      type={type}
      className={[styles.pill, styles[variant], morph ? styles.morph : '', className].filter(Boolean).join(' ')}
      {...rest}
    />
  );
}
