/** Picks a photo layout from the number and shape of pictures, varied per article. */
export type Layout = 'hero' | 'inset' | 'pair' | 'trio' | 'trio-flip' | 'bento' | 'masonry' | 'carousel' | 'mosaic';

export function pickLayout(count: number, seed: number, portraitShare = 0): Layout {
  const odd = Math.abs(seed) % 2 === 1;
  if (count <= 1) return odd || portraitShare > 0.5 ? 'inset' : 'hero';
  if (count === 2) return 'pair';
  if (count === 3) return odd ? 'trio-flip' : 'trio';
  if (count <= 6) return portraitShare > 0.5 || odd ? 'masonry' : 'bento';
  return odd ? 'mosaic' : 'carousel';
}
