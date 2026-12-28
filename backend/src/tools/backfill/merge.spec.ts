import { buildPatch } from './merge';
import { MovieRow } from './gaps';

const empty: MovieRow = {
  id: '1',
  slug: 's',
  title: 't',
  originalTitle: null,
  mediaType: 'MOVIE',
  description: null,
  externalId: null,
  imdbId: null,
  originalLanguage: null,
  trailerUrl: null,
  posterUrl: null,
  backdropUrl: null,
  logoUrl: null,
  backdrops: [],
  posters: [],
  genres: [],
  duration: null,
  rating: null,
  releaseDate: null,
  time: null,
};

describe('buildPatch', () => {
  it('does not take KKPhim imdb id or rating unless the KKPhim<->TMDB link was verified', () => {
    const kk = { tmdb: { vote_average: 6.4 }, imdb: { id: 'tt9' }, content: 'ok' };
    const unverified = buildPatch(empty, { kk });
    expect(unverified.imdbId).toBeUndefined();
    expect(unverified.rating).toBeUndefined();
    expect(unverified.description).toBe('ok');
    const verified = buildPatch(empty, { kk, kkVerified: true });
    expect(verified.imdbId).toBe('tt9');
    expect(verified.rating).toBe(6.4);
  });

  it('fills gaps from KKPhim', () => {
    const p = buildPatch(empty, {
      kk: {
        content: '<p>Hi&nbsp;there</p>',
        origin_name: 'Orig',
        time: '1 giờ 30 phút',
        year: 2020,
        trailer_url: 'https://www.youtube.com/watch?v=abc',
        category: [{ name: 'Drama' }],
        tmdb: { vote_average: 6.4 },
        imdb: { id: 'tt9' },
      },
      kkVerified: true,
    });
    expect(p).toMatchObject({
      description: 'Hi there',
      originalTitle: 'Orig',
      time: '1 giờ 30 phút',
      duration: 90,
      genres: ['Drama'],
      trailerUrl: 'https://www.youtube.com/watch?v=abc',
      rating: 6.4,
      imdbId: 'tt9',
    });
    expect(p.releaseDate?.toISOString()).toBe('2020-01-01T00:00:00.000Z');
  });

  it('never overwrites a value that already exists', () => {
    const row = { ...empty, description: 'keep', rating: 8, genres: ['X'], imdbId: 'tt1' };
    const p = buildPatch(row, {
      kk: { content: 'new', tmdb: { vote_average: 1 }, category: [{ name: 'Y' }], imdb: { id: 'tt2' } },
    });
    expect(p.description).toBeUndefined();
    expect(p.rating).toBeUndefined();
    expect(p.genres).toBeUndefined();
    expect(p.imdbId).toBeUndefined();
  });

  it('ignores junk: empty/whitespace content, rating 0, unparsable time, year 0', () => {
    const p = buildPatch(empty, { kk: { content: '   ', time: 'Đang cập nhật', year: 0, tmdb: { vote_average: 0 } } });
    expect(p).toEqual({});
  });

  it('uses TMDB for what KKPhim lacks and prefers TMDB date over year', () => {
    const p = buildPatch(empty, {
      kk: { year: 2020 },
      tmdbId: '55',
      tmdb: {
        overview: 'Ov',
        original_language: 'en',
        vote_average: 7.26,
        release_date: '2021-05-04',
        runtime: 101,
        genres: [{ name: 'Action' }],
        external_ids: { imdb_id: 'tt5' },
        videos: {
          results: [
            { site: 'YouTube', type: 'Teaser', key: 't' },
            { site: 'YouTube', type: 'Trailer', key: 'tr', official: true },
          ],
        },
      },
    });
    expect(p).toMatchObject({
      description: 'Ov',
      externalId: '55',
      originalLanguage: 'en',
      rating: 7.3,
      duration: 101,
      genres: ['Action'],
      imdbId: 'tt5',
      trailerUrl: 'https://www.youtube.com/watch?v=tr',
    });
    expect(p.releaseDate?.toISOString()).toBe('2021-05-04T00:00:00.000Z');
  });

  it('uses the first episode_run_time for series when runtime is absent', () => {
    expect(buildPatch(empty, { tmdb: { episode_run_time: [42, 50] } }).duration).toBe(42);
  });

  it('takes uploaded image keys only for gaps and validates them by kind', () => {
    const p = buildPatch(empty, {
      stored: {
        logoUrl: 'movies/logo/s.webp',
        posterUrl: 'movies/poster/s.webp',
        backdropUrl: 'movies/backdrop/s.webp',
        backdrops: ['movies/gallery/backdrop/s/1.webp'],
        posters: [],
      },
    });
    expect(p).toMatchObject({
      logoUrl: 'movies/logo/s.webp',
      posterUrl: 'movies/poster/s.webp',
      backdropUrl: 'movies/backdrop/s.webp',
      backdrops: ['movies/gallery/backdrop/s/1.webp'],
    });
    expect(p.posters).toBeUndefined();
    expect(buildPatch(empty, { stored: { logoUrl: 'movies/poster/s.webp' } }).logoUrl).toBeUndefined();
    expect(
      buildPatch({ ...empty, logoUrl: 'movies/logo/x.webp' }, { stored: { logoUrl: 'movies/logo/s.webp' } }).logoUrl,
    ).toBeUndefined();
  });
});
