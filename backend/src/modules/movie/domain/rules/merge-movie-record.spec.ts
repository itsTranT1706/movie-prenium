import { applyEnrichment, mergeMovieRecord } from './merge-movie-record';
import { MovieRecord } from '../entities/movie-record';

const rec = (o: Partial<MovieRecord> = {}): MovieRecord => ({
  slug: 's',
  title: 'N',
  mediaType: 'movie',
  provider: 'kkphim',
  description: 'KK text',
  originalTitle: 'O',
  genres: [{ name: 'Drama', slug: 'drama' }],
  countries: [],
  castNames: [],
  directors: [],
  cast: [],
  backdrops: [],
  posters: [],
  year: 2020,
  releaseDate: new Date(2020, 0, 1),
  episodeCurrent: 'Full',
  quality: 'FHD',
  lang: 'Vietsub',
  status: 'complete',
  posterUrl: 'https://p',
  backdropUrl: 'https://b',
  ...o,
});

describe('mergeMovieRecord', () => {
  it('does not erase enriched fields when the incoming record is empty', () => {
    const existing = rec({
      description: 'rich',
      originalTitle: 'Keep',
      rating: 7.5,
      releaseDate: new Date('2019-05-05'),
      tmdbId: '9',
    });
    const d = mergeMovieRecord(
      existing,
      rec({
        description: '',
        originalTitle: '',
        genres: [],
        year: 0,
        tmdbId: undefined,
        rating: undefined,
        releaseDate: undefined,
      }),
    );
    expect(d).toMatchObject({ description: 'rich', originalTitle: 'Keep', rating: 7.5, tmdbId: '9' });
    expect(d.genres).toEqual(existing.genres);
    expect(d.releaseDate).toEqual(new Date('2019-05-05'));
  });
  it('never replaces an existing rating, releaseDate, description or tmdbId', () => {
    const d = mergeMovieRecord(
      rec({ description: 'rich', rating: 7.5, releaseDate: new Date('2019-05-05'), tmdbId: '9' }),
      rec({ rating: 3, tmdbId: '5' }),
    );
    expect(d).toMatchObject({ description: 'rich', rating: 7.5, tmdbId: '9' });
    expect(d.releaseDate).toEqual(new Date('2019-05-05'));
  });
  it('fills those fields for a new movie', () => {
    const d = mergeMovieRecord(null, rec({ rating: 6.4, tmdbId: '5' }));
    expect(d).toMatchObject({ description: 'KK text', originalTitle: 'O', rating: 6.4, tmdbId: '5' });
    expect(d.genres).toEqual([{ name: 'Drama', slug: 'drama' }]);
  });
  it('always refreshes the per-update fields', () => {
    const d = mergeMovieRecord(rec({ episodeCurrent: 'Tap 1', quality: 'HD', lang: 'x', status: 'ongoing' }), rec());
    expect(d).toMatchObject({
      episodeCurrent: 'Full',
      quality: 'FHD',
      lang: 'Vietsub',
      status: 'complete',
      slug: 's',
      provider: 'kkphim',
    });
  });
  it('keeps B2 poster/backdrop paths already stored', () => {
    const d = mergeMovieRecord(
      rec({ posterUrl: 'movies/poster/s.webp', backdropUrl: 'movies/backdrop/s.webp' }),
      rec(),
    );
    expect(d.posterUrl).toBe('movies/poster/s.webp');
    expect(d.backdropUrl).toBe('movies/backdrop/s.webp');
  });
  it('lets a non-empty title/genres correction reach an existing movie', () => {
    const d = mergeMovieRecord(
      rec({ originalTitle: 'Old' }),
      rec({ originalTitle: 'Corrected', genres: [{ name: 'Action', slug: 'action' }] }),
    );
    expect(d).toMatchObject({ originalTitle: 'Corrected', genres: [{ name: 'Action', slug: 'action' }] });
  });
  it('gives a brand-new movie without categories an empty genres array', () => {
    expect(mergeMovieRecord(null, rec({ genres: [] })).genres).toEqual([]);
  });
  it('does not erase cast, countries, directors or kind when sent empty for an existing movie', () => {
    const d = mergeMovieRecord(
      rec({ castNames: ['An'], countries: [{ name: 'Han', slug: 'han' }], directors: ['Chi'], kind: 'series' }),
      rec({ countries: [], castNames: [], directors: [], kind: '', trailerUrl: '' }),
    );
    expect(d).toMatchObject({ castNames: ['An'], directors: ['Chi'], kind: 'series' });
    expect(d.countries).toHaveLength(1);
  });
  it('keeps the stored duration and keeps stored cast/logo', () => {
    const cast = [{ id: 1, name: 'An', originalName: 'An', character: '', profileUrl: 'actors/1.webp', order: 0 }];
    const d = mergeMovieRecord(
      rec({ duration: 100, cast, logoUrl: 'movies/logo/s.webp', syncedAt: new Date(5) }),
      rec({ duration: 45 }),
    );
    expect(d.duration).toBe(100);
    expect(d.cast).toEqual(cast);
    expect(d.logoUrl).toBe('movies/logo/s.webp');
    expect(d.syncedAt).toEqual(new Date(5));
  });
  it('takes the incoming duration when none is stored', () => {
    expect(mergeMovieRecord(rec(), rec({ duration: 45 })).duration).toBe(45);
  });
});

describe('applyEnrichment', () => {
  it('TMDB rating replaces the rating, other fields fill only empty values', () => {
    const d = applyEnrichment(rec({ originalTitle: 'Keep', trailerUrl: 'old', rating: 5 }), {
      rating: 8.1,
      originalTitle: 'New',
      imdbId: 'tt1',
      trailerUrl: 'new',
      logo: 'movies/logo/s.webp',
      cast: [],
    });
    expect(d).toMatchObject({
      rating: 8.1,
      originalTitle: 'Keep',
      imdbId: 'tt1',
      trailerUrl: 'old',
      logoUrl: 'movies/logo/s.webp',
    });
    expect(d.cast).toEqual([]);
  });
  it('ignores empty enrichment', () => {
    const base = rec({ rating: 5 });
    expect(applyEnrichment(base, { rating: 0, cast: [] })).toEqual(base);
  });
});
