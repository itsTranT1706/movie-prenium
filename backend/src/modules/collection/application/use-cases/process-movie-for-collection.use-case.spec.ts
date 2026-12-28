import { FilmSeries, MovieToFile } from '../../domain';
import { ProcessMovieForCollectionUseCase } from './process-movie-for-collection.use-case';

const film: MovieToFile = {
  id: 'm1',
  externalId: '10',
  title: 'Dune 2',
  originalTitle: 'Dune: Part Two',
  mediaType: 'MOVIE',
  posterUrl: null,
  backdropUrl: null,
  description: null,
  releaseDate: new Date('2024-03-01'),
};
const series: FilmSeries = {
  tmdbId: '5',
  name: 'Dune Collection',
  overview: 'o',
  posterUrl: 'https://image.tmdb.org/t/p/w500/p.jpg',
  backdropUrl: 'https://image.tmdb.org/t/p/w1280/b.jpg',
  parts: [
    { tmdbId: '9', originalTitle: 'Dune', year: 2021 },
    { tmdbId: '10', originalTitle: 'Dune: Part Two', year: 2024 },
  ],
};

describe('ProcessMovieForCollectionUseCase', () => {
  const setup = (movie: MovieToFile | null, copy: (url: string, key: string) => string | null = (_, key) => key) => {
    const collections = {
      findMovieToFile: jest.fn(async () => movie),
      findByName: jest.fn(async () => null),
      upsert: jest.fn(async (_: object) => ({ id: 'c1' })),
      addMovie: jest.fn(async () => undefined),
      findFilm: jest.fn(async () => 'm0'),
    };
    const source = { seriesOf: jest.fn(async (): Promise<FilmSeries | null> => series) };
    const images = { rehostToKey: jest.fn(async (url: string, key: string) => copy(url, key)) };
    return {
      file: new ProcessMovieForCollectionUseCase(collections as any, source, images as any),
      collections,
      source,
    };
  };

  it('files a film with the parts of its series we have, by year, with our own pictures', async () => {
    const { file, collections } = setup(film);
    await file.execute('m1');
    expect(collections.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        tmdbId: 'col-5',
        slug: 'dune-collection',
        posterUrl: 'collections/poster/5.webp',
        backdropUrl: 'collections/backdrop/5.webp',
      }),
    );
    expect(collections.addMovie.mock.calls).toEqual([
      ['c1', 'm1', 2024],
      ['c1', 'm0', 2021],
    ]);
  });

  it('stores no picture rather than a link to TMDB', async () => {
    const { file, collections } = setup(film, () => null);
    await file.execute('m1');
    expect(collections.upsert.mock.calls[0][0]).toMatchObject({ posterUrl: undefined, backdropUrl: undefined });
  });

  it('files a season of a show under the name of the show', async () => {
    const { file, collections } = setup({ ...film, mediaType: 'TV', originalTitle: 'Squid Game (Season 2)' });
    await file.execute('m1');
    expect(collections.upsert).toHaveBeenCalledWith(expect.objectContaining({ name: 'Squid Game', tmdbId: 'tv-10' }));
    expect(collections.addMovie).toHaveBeenCalledWith('c1', 'm1', 2);
  });

  it('leaves a film alone that is in no series, or when TMDB is away', async () => {
    const { file, collections, source } = setup(film);
    source.seriesOf.mockResolvedValueOnce(null).mockRejectedValueOnce(new Error('TMDB answered 500'));
    await file.execute('m1');
    await file.execute('m1');
    expect(collections.addMovie).not.toHaveBeenCalled();
  });
});
