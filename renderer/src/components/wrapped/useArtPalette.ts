import { useEffect, useMemo, useState } from 'react';
import type { SummaryModel } from './cardTypes';
import { loadArt, readPalette } from './export/renderSummaryPng';
import { readableBackdrop, resolveArtPalette, type RGB } from './lib/artPalette';

/**
 * The summary card's wash colours as "r, g, b" strings: from the person's top track art (then top artist), falling back
 * to the series colours exactly as the PNG does, each darkened until the secondary text reads on it. The same maths as
 * the download, so the card and the PNG match.
 */
export function useArtPalette(model: SummaryModel): string[] {
  const urls = useMemo(
    () => [model.topTracks[0]?.imageUrl, model.topArtists[0]?.imageUrl, model.topTracks[1]?.imageUrl, model.topArtists[1]?.imageUrl],
    [model]
  );
  const [fallback] = useState(() => readPalette());
  const [colours, setColours] = useState<RGB[]>(fallback.accents);

  useEffect(() => {
    let cancelled = false;
    void resolveArtPalette(urls, fallback.accents, loadArt)
      .then((r) => {
        if (!cancelled) setColours(r.colours);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [urls, fallback]);

  return useMemo(
    () => colours.map((c) => readableBackdrop(c, fallback.text2Rgb, fallback.text2Alpha).join(', ')),
    [colours, fallback]
  );
}
