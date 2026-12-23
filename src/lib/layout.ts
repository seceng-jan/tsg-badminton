/**
 * Picks a photo layout from the number and shape of pictures, varied per article.
 * No layout crops a photo to a fixed frame: portraits stay portrait, landscapes stay landscape.
 */
export type Layout = 'hero' | 'inset' | 'pair' | 'rows' | 'masonry' | 'carousel';

export function pickLayout(count: number, seed: number, portraitShare = 0): Layout {
  const odd = Math.abs(seed) % 2 === 1;
  if (count <= 1) return odd || portraitShare > 0.5 ? 'inset' : 'hero';
  if (count === 2) return portraitShare === 0 ? 'rows' : 'pair';
  if (count <= 6) return odd && portraitShare < 0.3 ? 'masonry' : 'rows';
  return odd ? 'rows' : 'carousel';
}
