import { matchScore, rankIn, similarity } from './match-score';

/** A direction in the plane, [degrees] away from the taste. */
const at = (degrees: number) => [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
const taste = at(0);
const catalog = Array.from({ length: 100 }, (_, i) => at(i + 1));

describe('matchScore', () => {
  it('is the share of the catalog that fits less well', () => {
    expect(matchScore(at(10.5), taste, catalog)).toBe(90);
    expect(matchScore(at(30.5), taste, catalog)).toBe(70);
  });

  it('never promises everything, and keeps a poor match to itself', () => {
    expect(matchScore(at(0), taste, catalog)).toBe(99);
    expect(matchScore(at(40.5), taste, catalog)).toBe(60);
    expect(matchScore(at(41.5), taste, catalog)).toBeNull();
  });

  it('does not judge by a handful of movies', () => {
    expect(matchScore(at(0), taste, catalog.slice(0, 49))).toBeNull();
  });

  it('compares directions, not lengths', () => {
    expect(similarity([2, 0], [5, 0])).toBeCloseTo(1);
    expect(similarity([0, 0], [1, 0])).toBe(0);
    expect(rankIn([at(20), at(40)], taste, similarity(at(30), taste))).toBe(0.5);
  });
});
