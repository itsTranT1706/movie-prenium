import { toMovieSummary } from './movie-summary.mapper';

describe('toMovieSummary', () => {
  const row = {
    id: 'm1', externalId: '603', slug: 'ma-tran', title: 'Ma Trận', originalTitle: 'The Matrix', mediaType: 'MOVIE',
    description: 'd', posterUrl: 'p', backdropUrl: 'b', logoUrl: 'l', trailerUrl: 't', releaseDate: new Date('1999-03-31'),
    duration: 136, rating: 8.2, genres: ['Hành động'], backdrops: ['x', 'y'], posters: ['z'], cast: [{ id: 1 }],
  };

  it('returns null for a missing movie', () => {
    expect(toMovieSummary(null)).toBeNull();
    expect(toMovieSummary(undefined)).toBeNull();
  });

  it('keeps exactly the summary fields and drops heavy columns', () => {
    const out = toMovieSummary(row)!;
    expect(Object.keys(out).sort()).toEqual(
      ['backdropUrl', 'description', 'duration', 'externalId', 'genres', 'id', 'isExclusive', 'mediaType', 'posterUrl', 'rating', 'releaseDate', 'slug', 'title'].sort(),
    );
    expect(out).not.toHaveProperty('backdrops');
    expect(out).not.toHaveProperty('cast');
    expect(out.title).toBe('Ma Trận');
  });
});
