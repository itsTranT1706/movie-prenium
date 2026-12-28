import { tasteVector } from './taste-vector';

const NOW = Date.parse('2026-12-27T00:00:00Z');
const event = (movieId: string, weight: number, daysAgo = 0) => ({
  movieId,
  weight,
  createdAt: new Date(NOW - daysAgo * 86_400_000),
});
const vectors = new Map([
  ['action', [1, 0]],
  ['romance', [0, 1]],
]);

describe('tasteVector', () => {
  it('leans to what weighs more and always has length 1', () => {
    const taste = tasteVector([event('action', 0.8), event('romance', 0.4)], vectors, NOW)!;
    expect(taste[0]).toBeCloseTo(2 * taste[1]);
    expect(Math.hypot(...taste)).toBeCloseTo(1);
  });

  it('counts half after 30 days', () => {
    const [action, romance] = tasteVector([event('action', 1, 30), event('romance', 1)], vectors, NOW)!;
    expect(action).toBeCloseTo(romance / 2);
  });

  it('is nothing when likes and dislikes cancel out or no movie has a vector', () => {
    expect(tasteVector([event('action', 1), event('action', -1)], vectors, NOW)).toBeNull();
    expect(tasteVector([event('unknown', 1)], vectors, NOW)).toBeNull();
    expect(tasteVector([], vectors, NOW)).toBeNull();
  });
});
