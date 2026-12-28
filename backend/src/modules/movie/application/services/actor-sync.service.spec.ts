jest.mock('timers/promises', () => ({ setTimeout: () => Promise.resolve() }));

import { ActorSyncService } from './actor-sync.service';

const HANKS = {
  externalId: '7',
  name: 'Tom Hanks',
  photoUrl: 'https://image.tmdb.org/t/p/w500/p.jpg',
  knownFor: 'Acting',
};

describe('ActorSyncService', () => {
  const setup = ({
    photo = 'actors/7.webp',
    credits = [],
    candidates = [],
  }: { photo?: string | null; credits?: object[]; candidates?: object[] } = {}) => {
    const actors: any = {
      upsertByExternalId: jest.fn(async () => ({ id: 'a1' })),
      setMovies: jest.fn(),
      findByExternalId: jest.fn(async () => ({ id: 'a1' })),
    };
    const matcher: any = {
      findIdsByTmdbIds: jest.fn(async (ids: string[]) => (ids.includes('1') ? [{ id: 'm1' }] : [])),
      findByOriginalTitles: jest.fn(async () => candidates),
    };
    const source: any = {
      popular: jest.fn(async (page: number) => (page === 1 ? [HANKS] : [])),
      creditsOf: jest.fn(async () => credits),
    };
    const images: any = { rehostActorPhoto: jest.fn(async () => photo) };
    return { service: new ActorSyncService(actors, matcher, source, images), actors, images };
  };

  it.each(['actors/7.webp', null])('stores our copy of a photo or nothing, never the link: %s', async (photo) => {
    const { service, actors, images } = setup({ photo });
    await service.syncPopularActors(3);
    expect(images.rehostActorPhoto).toHaveBeenCalledWith('7', HANKS.photoUrl);
    expect(actors.upsertByExternalId).toHaveBeenCalledTimes(1);
    expect(actors.upsertByExternalId.mock.calls[0][0]).toMatchObject({ externalId: '7', profileUrl: photo });
  });

  it('links movies by id, and by title when the year fits', async () => {
    const { service, actors } = setup({
      credits: [
        { movieId: '1', originalTitle: 'Big', year: 1988 },
        { movieId: '2', originalTitle: 'Cast Away', year: 2000 },
      ],
      candidates: [
        { id: 'm2', originalTitle: 'CAST AWAY', releaseDate: '2001-01-05' },
        { id: 'm3', originalTitle: 'Big', releaseDate: '2010-01-01' },
      ],
    });
    expect(await service.syncActorMovies('7')).toEqual({ linkedCount: 2, byExternalId: 1, byTitle: 1 });
    expect(actors.setMovies).toHaveBeenCalledWith('a1', ['m1', 'm2']);
  });
});
