jest.mock('@/shared/infrastructure/prisma', () => ({ PrismaService: class {} }));
jest.mock('@prisma/client', () => ({ MediaType: { MOVIE: 'MOVIE', TV: 'TV' } }));

import { PrismaMovieRepository } from './prisma-movie.repository';
import { Movie } from '../../domain';

describe('PrismaMovieRepository is read-only', () => {
  it('save() throws and never writes to movies', async () => {
    const prisma: any = { movie: { create: jest.fn(), update: jest.fn(), findFirst: jest.fn() } };
    const repo = new PrismaMovieRepository(prisma);
    const m = Movie.create('id-1', { title: 'T', slug: 'oak', mediaType: 'movie', provider: 'kkphim', genres: [] } as any);
    await expect(repo.save(m)).rejects.toThrow('Movies are written by the sync cron only');
    expect(prisma.movie.create).not.toHaveBeenCalled();
    expect(prisma.movie.update).not.toHaveBeenCalled();
  });
});
