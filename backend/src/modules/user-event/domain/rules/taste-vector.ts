const HALF_LIFE_MS = 30 * 86_400_000;

export interface WeightedEvent {
  movieId: string;
  weight: number;
  createdAt: Date;
}

/**
 * What somebody likes, as a vector: the vectors of the movies they had to do with, by how much that says and how long
 * ago it was. Null when nothing is left to go by. Its length is 1, as the store compares directions only.
 */
export function tasteVector(
  events: WeightedEvent[],
  vectors: Map<string, number[]>,
  now = Date.now(),
): number[] | null {
  let sum: number[] | null = null;
  for (const { movieId, weight, createdAt } of events) {
    const vector = vectors.get(movieId);
    if (!vector) continue;
    const factor = weight * 2 ** (-(now - createdAt.getTime()) / HALF_LIFE_MS);
    sum = vector.map((value, i) => (sum?.[i] ?? 0) + value * factor);
  }
  const length = Math.hypot(...(sum ?? []));
  return sum && length > 0 ? sum.map((value) => value / length) : null;
}
