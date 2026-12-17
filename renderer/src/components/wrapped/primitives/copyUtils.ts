/** A small stable hash (FNV-1a), so a seed always picks the same variant. */
export function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** One of `variants`, chosen deterministically by the seed (use userId + card id). */
export function pick<T>(variants: readonly T[], seed: string): T {
  return variants[hashSeed(seed) % variants.length];
}
