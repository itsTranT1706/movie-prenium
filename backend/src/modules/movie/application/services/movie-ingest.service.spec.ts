import { MovieIngestService } from './movie-ingest.service';

const TMDB_LOGO = 'https://image.tmdb.org/t/p/w500/logo.png';
const TMDB = (p: string) => `https://image.tmdb.org/t/p/w185/${p}.jpg`;
const rec = (o: any = {}) => ({
  slug: 'phim-a',
  title: 'Phim A',
  originalTitle: 'Film A',
  mediaType: 'movie',
  kind: 'single',
  year: 2021,
  description: 'Mo ta',
  releaseDate: new Date(2021, 0, 1),
  duration: 90,
  rating: 5,
  trailerUrl: 'https://youtu.be/x',
  tmdbId: '55',
  provider: 'kkphim',
  genres: [{ name: 'Hanh Dong', slug: 'hanh-dong' }],
  countries: [{ name: 'Han Quoc', slug: 'han-quoc' }],
  castNames: ['An', 'Binh'],
  directors: ['Cuong'],
  cast: [],
  backdrops: [],
  posters: [],
  quality: 'FHD',
  lang: 'Vietsub',
  episodeCurrent: 'Full',
  status: 'complete',
  ...o,
});
const source = (o: any = {}) => ({
  record: rec(o.record),
  images: {
    poster: 'https://phimimg.com/p.jpg',
    backdrop: 'https://phimimg.com/t.jpg',
    posters: ['https://image.tmdb.org/t/p/original/p.jpg'],
    backdrops: ['https://image.tmdb.org/t/p/original/b.jpg'],
    ...o.images,
  },
});
const enrichment = {
  rating: 7.8,
  originalTitle: 'Film A',
  imdbId: 'tt123',
  originalLanguage: 'ko',
  logo: TMDB_LOGO,
  cast: [
    { id: 1, name: 'An', originalName: 'An', character: 'X', profileUrl: TMDB('a'), order: 0, actorName: 'An' },
    { id: 2, name: 'Bo', originalName: 'Bo', character: 'Y', profileUrl: TMDB('b'), order: 1, actorName: 'Bo' },
  ],
};

const mk = (existing: any = null, src: any = source()) => {
  const src_: any = { fetch: jest.fn(async () => src), recentlyUpdated: jest.fn() };
  const enricher: any = { enrich: jest.fn(async () => enrichment) };
  const writer: any = {
    findBySlug: jest.fn(async () => existing),
    findHosted: jest.fn(async () => null),
    upsert: jest.fn(async (_record: any) => ({ id: existing?.id ?? 'new-id', created: !existing })),
  };
  const images: any = {
    processExternalImageUrl: jest.fn(async (_u: string, slug: string, kind: string) => `movies/${kind}/${slug}.webp`),
    rehostActorPhoto: jest.fn(async (id: number) => `actors/${id}.webp`),
  };
  const events: any = { emit: jest.fn() };
  const svc = new MovieIngestService(src_, enricher, writer, images, events);
  return { svc, source: src_, enricher, writer, images, events };
};
const saved = (m: any) => m.writer.upsert.mock.calls[0][0];

it('leaves a movie we host alone, pictures included', async () => {
  const m = mk({ id: 'ours' });
  m.writer.findHosted.mockResolvedValue('ours');
  expect(await m.svc.ingest('phim-a')).toEqual({ id: 'ours', created: false });
  expect(m.source.fetch).not.toHaveBeenCalled();
  expect(m.images.processExternalImageUrl).not.toHaveBeenCalled();
  expect(m.writer.upsert).not.toHaveBeenCalled();
});

describe('MovieIngestService.ingest', () => {
  it('creates a new movie with every field, marks syncedAt and emits movie.saved', async () => {
    const m = mk();
    expect(await m.svc.ingest('phim-a')).toEqual({ id: 'new-id', created: true });
    expect(saved(m)).toMatchObject({
      slug: 'phim-a',
      provider: 'kkphim',
      title: 'Phim A',
      kind: 'single',
      year: 2021,
      mediaType: 'movie',
      duration: 90,
      castNames: ['An', 'Binh'],
      directors: ['Cuong'],
      trailerUrl: 'https://youtu.be/x',
      rating: 7.8,
      imdbId: 'tt123',
      logoUrl: 'movies/logo/phim-a.webp',
      tmdbId: '55',
      posterUrl: 'movies/poster/phim-a.webp',
      backdropUrl: 'movies/backdrop/phim-a.webp',
    });
    expect(saved(m).syncedAt).toBeInstanceOf(Date);
    expect(saved(m).cast.map((c: any) => c.profileUrl)).toEqual(['actors/1.webp', 'actors/2.webp']);
    expect(m.enricher.enrich).toHaveBeenCalledWith('55', 'movie', { withCast: true });
    expect(m.source.fetch).toHaveBeenCalledWith('phim-a', { withImages: true });
    expect(m.events.emit).toHaveBeenCalledWith('movie.saved', { movieId: 'new-id', isNew: true });
  });

  it('re-hosts poster/backdrop on our storage and never writes a tmdb.org link', async () => {
    const m = mk();
    await m.svc.ingest('phim-a');
    expect(m.images.processExternalImageUrl).toHaveBeenCalledWith(
      'https://image.tmdb.org/t/p/original/p.jpg',
      'phim-a',
      'poster',
    );
    expect(JSON.stringify(m.writer.upsert.mock.calls)).not.toContain('tmdb.org');
  });

  it('falls back to the KKPhim CDN link, never tmdb, when re-hosting fails', async () => {
    const m = mk();
    m.images.processExternalImageUrl.mockImplementation(async (_u: string, slug: string, kind: string) =>
      kind === 'logo' ? `movies/logo/${slug}.webp` : null,
    );
    await m.svc.ingest('phim-a');
    expect(saved(m).posterUrl).toBe('https://phimimg.com/p.jpg');
    expect(saved(m).backdropUrl).toBe('https://phimimg.com/t.jpg');
    expect(JSON.stringify(m.writer.upsert.mock.calls)).not.toContain('tmdb.org');
  });

  it('never stores a relative KKPhim image path when the re-host fails', async () => {
    const m = mk(null, source({ images: { poster: '/upload/p.jpg', backdrop: '/upload/t.jpg' } }));
    m.images.processExternalImageUrl.mockResolvedValue(null);
    await m.svc.ingest('phim-a');
    expect(saved(m).posterUrl ?? null).toBeNull();
    expect(saved(m).backdropUrl ?? null).toBeNull();
  });

  it('does not store a TMDB logo link when logo re-host fails', async () => {
    const m = mk();
    m.images.processExternalImageUrl.mockImplementation(async (u: string, slug: string, kind: string) =>
      kind === 'logo' ? u : `movies/${kind}/${slug}.webp`,
    );
    await m.svc.ingest('phim-a');
    expect(saved(m).logoUrl).toBeUndefined();
    expect(JSON.stringify(m.writer.upsert.mock.calls)).not.toContain('tmdb.org');
  });

  it('refreshes an already complete movie from the source detail only', async () => {
    const cast = [{ id: 1, name: 'An', originalName: 'An', character: '', profileUrl: 'actors/1.webp', order: 0 }];
    const existing = rec({
      id: 'm1',
      posterUrl: 'movies/poster/phim-a.webp',
      backdropUrl: 'movies/backdrop/phim-a.webp',
      logoUrl: 'movies/logo/phim-a.webp',
      cast,
      rating: 7,
      syncedAt: new Date(),
    });
    const m = mk(existing);
    expect(await m.svc.ingest('phim-a')).toEqual({ id: 'm1', created: false });
    expect(m.enricher.enrich).not.toHaveBeenCalled();
    expect(m.images.processExternalImageUrl).not.toHaveBeenCalled();
    expect(m.images.rehostActorPhoto).not.toHaveBeenCalled();
    expect(saved(m)).toMatchObject({
      id: 'm1',
      posterUrl: 'movies/poster/phim-a.webp',
      episodeCurrent: 'Full',
      cast,
      rating: 7,
    });
  });

  it('skips the images API and the cast when both are already stored', async () => {
    const cast = [{ id: 1, name: 'An', originalName: 'An', character: '', profileUrl: 'actors/1.webp', order: 0 }];
    const existing = rec({
      id: 'm1',
      posterUrl: 'movies/poster/phim-a.webp',
      backdropUrl: 'movies/backdrop/phim-a.webp',
      cast,
      rating: 7,
      syncedAt: new Date(),
    }); // no logo yet: enrichment runs, cast does not
    const m = mk(existing);
    await m.svc.ingest('phim-a');
    expect(m.source.fetch).toHaveBeenCalledWith('phim-a', { withImages: false });
    expect(m.enricher.enrich).toHaveBeenCalledWith('55', 'movie', { withCast: false });
    expect(m.images.rehostActorPhoto).not.toHaveBeenCalled();
  });

  it('returns null and writes nothing when the source no longer has the movie', async () => {
    const m = mk(null, null);
    expect(await m.svc.ingest('gone')).toBeNull();
    expect(m.writer.upsert).not.toHaveBeenCalled();
    expect(m.enricher.enrich).not.toHaveBeenCalled();
    expect(m.events.emit).not.toHaveBeenCalled();
  });

  it('enriches with the media type of the record', async () => {
    const m = mk(null, source({ record: { mediaType: 'tv' } }));
    await m.svc.ingest('phim-a');
    expect(m.enricher.enrich).toHaveBeenCalledWith('55', 'tv', { withCast: true });
  });

  it('uses the stored numeric TMDB id when the source has none', async () => {
    const m = mk(rec({ id: 'm1', tmdbId: '77' }), source({ record: { tmdbId: undefined } }));
    await m.svc.ingest('phim-a');
    expect(m.enricher.enrich).toHaveBeenCalledWith('77', 'movie', { withCast: true });
  });

  it('skips enrichment without a TMDB id', async () => {
    const m = mk(null, source({ record: { tmdbId: undefined } }));
    await m.svc.ingest('phim-a');
    expect(m.enricher.enrich).not.toHaveBeenCalled();
    expect(saved(m).syncedAt).toBeInstanceOf(Date);
  });

  it('still ingests when enrichment fails or returns nothing', async () => {
    const m = mk();
    m.enricher.enrich.mockRejectedValue(new Error('tmdb down'));
    await expect(m.svc.ingest('phim-a')).resolves.toMatchObject({ created: true });
    expect(saved(m).logoUrl).toBeUndefined();
    expect(saved(m).cast).toEqual([]);
  });

  it('keeps a stored cast and does not re-host photos for it', async () => {
    const cast = [{ id: 9, name: 'Z', originalName: 'Z', character: '', profileUrl: 'actors/9.webp', order: 0 }];
    const m = mk(
      rec({
        id: 'm1',
        cast,
        syncedAt: new Date(),
        posterUrl: 'movies/poster/phim-a.webp',
        backdropUrl: 'movies/backdrop/phim-a.webp',
      }),
    );
    await m.svc.ingest('phim-a');
    expect(m.enricher.enrich).toHaveBeenCalled();
    expect(m.images.rehostActorPhoto).not.toHaveBeenCalled();
    expect(saved(m).cast).toEqual(cast);
  });
});

describe('MovieIngestService: cast photos', () => {
  it('stores re-hosted paths and never a tmdb.org link', async () => {
    const m = mk();
    await m.svc.ingest('phim-a');
    expect(m.images.rehostActorPhoto).toHaveBeenCalledWith(1, TMDB('a'));
    expect(JSON.stringify(saved(m).cast)).not.toContain('tmdb.org');
  });
  it('stores profileUrl null (member kept) when a re-host fails or throws', async () => {
    const m = mk();
    m.images.rehostActorPhoto.mockImplementation(async (id: number) => {
      if (id === 1) throw new Error('b2');
      return null;
    });
    await m.svc.ingest('phim-a');
    expect(saved(m).cast).toHaveLength(2);
    expect(saved(m).cast.every((c: any) => c.profileUrl === null)).toBe(true);
  });
});

describe('MovieIngestService: source wins over TMDB for what it already sent', () => {
  it('keeps the source trailer and original title while TMDB still supplies rating, imdb id and logo', async () => {
    const m = mk();
    m.enricher.enrich.mockResolvedValue({
      ...enrichment,
      trailerUrl: 'https://youtu.be/from-tmdb',
      originalTitle: 'TMDB title',
    });
    await m.svc.ingest('phim-a');
    expect(saved(m)).toMatchObject({
      trailerUrl: 'https://youtu.be/x',
      originalTitle: 'Film A',
      rating: 7.8,
      imdbId: 'tt123',
      logoUrl: 'movies/logo/phim-a.webp',
    });
  });
});
