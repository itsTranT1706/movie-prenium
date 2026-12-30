/** Below this the number would only put people off, so none is shown. */
export const MIN_SCORE = 60;
const MAX_SCORE = 99;
/** With fewer movies to compare with, a percentage means little. */
export const MIN_SAMPLE = 50;

export function similarity(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let dot = 0;
  let lengthA = 0;
  let lengthB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    lengthA += a[i] ** 2;
    lengthB += b[i] ** 2;
  }
  return lengthA && lengthB ? dot / Math.sqrt(lengthA * lengthB) : 0;
}

/** Share of the sample, 0 to 1, that is less similar to [to] than [value] is. */
export function rankIn(sample: ArrayLike<number>[], to: ArrayLike<number>, value: number): number {
  return sample.filter((vector) => similarity(vector, to) < value).length / sample.length;
}

/**
 * How well a movie fits a taste, in percent. The similarity itself is no percentage: for texts about movies it stays
 * in a narrow band. So the movie is ranked among a sample of the catalog. Null when it does not fit well enough to tell.
 */
export function matchScore(movie: ArrayLike<number>, taste: ArrayLike<number>, sample: ArrayLike<number>[]) {
  if (sample.length < MIN_SAMPLE) return null;
  const score = Math.min(MAX_SCORE, Math.round(rankIn(sample, taste, similarity(movie, taste)) * 100));
  return score >= MIN_SCORE ? score : null;
}
