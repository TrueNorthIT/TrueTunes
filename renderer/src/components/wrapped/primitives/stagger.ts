import type { CSSProperties } from 'react';

/** Style for the i-th item of a staggered reveal; pair with the `.stagger` class from primitives.module.css. */
export function staggerStyle(i: number): CSSProperties {
  return { '--i': i } as CSSProperties;
}
