import { computeGaps, GAP_SQL, ANY_GAP_SQL, MovieRow, activeGaps } from './gaps';

const full: MovieRow = {
  id: '1',
  slug: 's',
  title: 't',
  originalTitle: 'o',
  mediaType: 'MOVIE',
  description: 'd',
  externalId: '1',
  imdbId: 'tt1',
  originalLanguage: 'en',
  trailerUrl: 'https://y',
  posterUrl: 'movies/poster/s.webp',
  backdropUrl: 'movies/backdrop/s.webp',
  logoUrl: 'movies/logo/s.webp',
  backdrops: ['a'],
  posters: ['b'],
  genres: ['Drama'],
  duration: 100,
  rating: 7,
  releaseDate: new Date('2020-01-01'),
  time: '100 phút',
};

describe('computeGaps', () => {
  it('returns nothing for a complete row', () => expect(computeGaps(full)).toEqual([]));

  it('treats null, empty string, whitespace and empty arrays as gaps', () => {
    const gaps = computeGaps({
      ...full,
      description: '  ',
      imdbId: null,
      genres: [],
      backdrops: [],
      duration: null,
      rating: null,
    });
    expect(gaps.sort()).toEqual(['backdrops', 'description', 'duration', 'genres', 'imdbId', 'rating']);
  });

  it('treats an invalid logo (poster folder / unknown host) as a gap', () => {
    expect(computeGaps({ ...full, logoUrl: 'movies/poster/s.webp' })).toEqual(['logoUrl']);
    expect(computeGaps({ ...full, logoUrl: 'https://example.com/x.png' })).toEqual(['logoUrl']);
    // DB stores only our own format: a TMDB link is a gap so it gets re-hosted on B2, an owned file (path or CDN URL) is not.
    expect(computeGaps({ ...full, logoUrl: 'https://image.tmdb.org/t/p/w500/x.png' })).toEqual(['logoUrl']);
    expect(computeGaps({ ...full, logoUrl: 'https://img.phephimblog.buzz/movies/logo/x.webp' })).toEqual([]);
  });

  it('a rating of 0 is a value, not a gap', () => {
    expect(computeGaps({ ...full, rating: 0 })).toEqual([]);
  });
});

describe('GAP_SQL', () => {
  it('has an expression for every gap and combines them', () => {
    expect(Object.keys(GAP_SQL).sort()).toEqual([
      'backdropUrl',
      'backdrops',
      'description',
      'duration',
      'externalId',
      'genres',
      'imdbId',
      'logoUrl',
      'originalLanguage',
      'originalTitle',
      'posterUrl',
      'posters',
      'rating',
      'releaseDate',
      'time',
      'trailerUrl',
    ]);
    expect(ANY_GAP_SQL).toContain('"imdbId" IS NULL');
    expect(ANY_GAP_SQL.startsWith('(')).toBe(true);
  });
});

describe('activeGaps (only what this run can fill)', () => {
  const p = (...n: (1 | 2 | 3)[]) => new Set(n);
  it('phase 1 covers KKPhim-only fields, never TMDB-only ones', () => {
    const g = activeGaps(p(1), { backdrops: 3, posters: 0 });
    expect(g).toEqual(
      expect.arrayContaining([
        'description',
        'originalTitle',
        'genres',
        'time',
        'duration',
        'releaseDate',
        'trailerUrl',
      ]),
    );
    for (const t of [
      'externalId',
      'imdbId',
      'originalLanguage',
      'rating',
      'logoUrl',
      'backdrops',
      'posters',
      'posterUrl',
      'backdropUrl',
    ] as const)
      expect(g).not.toContain(t);
  });
  it('phase 2 adds the TMDB fields; gallery gaps only when a gallery is requested', () => {
    const g = activeGaps(p(2), { backdrops: 3, posters: 0 });
    expect(g).toEqual(
      expect.arrayContaining([
        'externalId',
        'imdbId',
        'originalLanguage',
        'rating',
        'logoUrl',
        'posterUrl',
        'backdropUrl',
        'backdrops',
      ]),
    );
    expect(g).not.toContain('posters');
    expect(activeGaps(p(2), { backdrops: 0, posters: 2 })).toEqual(expect.arrayContaining(['posters']));
    expect(activeGaps(p(2), { backdrops: 0, posters: 2 })).not.toContain('backdrops');
  });
  it('phase 3 alone has no field gaps; computeGaps honours the filter', () => {
    expect(activeGaps(p(3), { backdrops: 3, posters: 0 })).toEqual([]);
    const row = { ...full, imdbId: null, description: null } as MovieRow;
    expect(computeGaps(row, ['description'])).toEqual(['description']);
    expect(computeGaps(row, [])).toEqual([]);
  });
});
