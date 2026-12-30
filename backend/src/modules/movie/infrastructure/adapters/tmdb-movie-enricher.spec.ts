import { TmdbMovieEnricher } from './tmdb-movie-enricher';

const details = {
  rating: 7.8,
  originalTitle: 'Orig',
  imdbId: 'tt1',
  originalLanguage: 'ko',
  trailerUrl: 'https://yt/x',
  logoUrl: 'https://image.tmdb.org/l.png',
};
const castOf = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    name: 'Tom',
    originalName: 'Tom',
    character: 'C',
    profileUrl: `https://image.tmdb.org/t/p/w185/${i}.jpg`,
    order: i,
  }));

const mk = (o: { details?: any; cast?: any[]; person?: any } = {}) => {
  const tmdb: any = {
    getMovieDetails: jest.fn(async () => ('details' in o ? o.details : details)),
    getTVShowDetails: jest.fn(async () => ('details' in o ? o.details : details)),
    getMovieCast: jest.fn(async () => o.cast ?? castOf(2)),
    getDirectors: jest.fn(async () => ['Denis Villeneuve']),
  };
  const client: any = { getPersonDetails: jest.fn(async () => o.person ?? null) };
  return { enr: new TmdbMovieEnricher(tmdb, client), tmdb, client };
};

describe('TmdbMovieEnricher.enrich', () => {
  it('returns details and the cast with the external tmdb photo link', async () => {
    const { enr, tmdb } = mk();
    const r = (await enr.enrich('55', 'movie'))!;
    expect(r).toMatchObject({
      rating: 7.8,
      originalTitle: 'Orig',
      imdbId: 'tt1',
      originalLanguage: 'ko',
      trailerUrl: 'https://yt/x',
      logo: details.logoUrl,
    });
    expect(r.cast[0]).toMatchObject({
      id: 1,
      name: 'Tom',
      profileUrl: 'https://image.tmdb.org/t/p/w185/0.jpg',
      actorName: 'Tom',
      order: 0,
    });
    expect(tmdb.getMovieCast).toHaveBeenCalledWith('55', 'movie');
  });
  it('skips the cast fetch and person lookups when withCast is false', async () => {
    const { enr, tmdb, client } = mk({
      cast: [{ id: 3, name: '王', originalName: '王', character: '', profileUrl: null, order: 0 }],
    });
    const r = (await enr.enrich('55', 'movie', { withCast: false }))!;
    expect(r.rating).toBe(7.8);
    expect(r.cast).toEqual([]);
    expect(tmdb.getMovieCast).not.toHaveBeenCalled();
    expect(client.getPersonDetails).not.toHaveBeenCalled();
  });
  it('uses the tv endpoint for tv', async () => {
    const { enr, tmdb } = mk();
    await enr.enrich('55', 'tv');
    expect(tmdb.getTVShowDetails).toHaveBeenCalledWith('55');
    expect(tmdb.getMovieDetails).not.toHaveBeenCalled();
  });
  it('keeps the top 20 cast only', async () => {
    const { enr } = mk({ cast: castOf(30) });
    expect((await enr.enrich('55', 'movie'))!.cast).toHaveLength(20);
  });
  it('resolves a Latin name: name, then originalName, then also_known_as', async () => {
    const cast = [
      { id: 1, name: 'Tom', originalName: 'x', character: '', profileUrl: null, order: 0 },
      { id: 2, name: '李', originalName: 'Li Lei', character: '', profileUrl: null, order: 1 },
      { id: 3, name: '王', originalName: '王', character: '', profileUrl: null, order: 2 },
      { id: 4, name: '张', originalName: '张', character: '', profileUrl: null, order: 3 },
    ];
    const { enr, client } = mk({ cast });
    client.getPersonDetails.mockImplementation(async (id: number) =>
      id === 3 ? { also_known_as: ['王', 'Wang Wu'] } : { also_known_as: ['张'] },
    );
    const r = (await enr.enrich('55', 'movie'))!;
    expect(r.cast.map((c) => c.actorName)).toEqual(['Tom', 'Li Lei', 'Wang Wu', null]);
    expect(client.getPersonDetails).toHaveBeenCalledTimes(2);
  });
  it('gives actorName null when the person lookup throws', async () => {
    const { enr, client } = mk({
      cast: [{ id: 3, name: '王', originalName: '王', character: '', profileUrl: null, order: 0 }],
    });
    client.getPersonDetails.mockRejectedValue(new Error('429'));
    expect((await enr.enrich('55', 'movie'))!.cast[0].actorName).toBeNull();
  });
  it('returns null when TMDB has neither details nor cast, and never throws', async () => {
    expect(await mk({ details: null, cast: [] }).enr.enrich('55', 'movie')).toBeNull();
    const m = mk();
    m.tmdb.getMovieDetails.mockRejectedValue(new Error('x'));
    m.tmdb.getMovieCast.mockRejectedValue(new Error('x'));
    expect(await m.enr.enrich('55', 'movie')).toBeNull();
  });
  it('still returns the cast when details are missing', async () => {
    const r = await mk({ details: null }).enr.enrich('55', 'movie');
    expect(r!.cast).toHaveLength(2);
    expect(r!.rating).toBeUndefined();
  });
});

describe('TmdbMovieEnricher.credits', () => {
  it('gives the top cast and the directors without asking for the rest', async () => {
    const { enr, tmdb } = mk({ cast: castOf(30) });
    const { cast, directors } = await enr.credits('55', 'tv', 2);
    expect(cast).toHaveLength(20);
    expect(cast[0]).toMatchObject({ id: 1, actorName: 'Tom' });
    expect(directors).toEqual(['Denis Villeneuve']);
    expect(tmdb.getDirectors).toHaveBeenCalledWith('55', 'tv', 2);
    expect(tmdb.getTVShowDetails).not.toHaveBeenCalled();
  });
});
