import type { PrismaService } from '@/shared/infrastructure/prisma';
import { PrismaSubtitleRepository } from './prisma-subtitle.repository';

describe('PrismaSubtitleRepository.findByEpisode', () => {
  const whereFor = async (episodeNumber: number | null) => {
    const findMany = jest.fn().mockResolvedValue([]);
    const prisma = { subtitle: { findMany } } as unknown as PrismaService;
    await new PrismaSubtitleRepository(prisma).findByEpisode('m1', episodeNumber);
    return findMany.mock.calls[0][0].where;
  };
  const filmOrFirst = { movieId: 'm1', OR: [{ episodeNumber: null }, { episodeNumber: 1 }] };

  it('treats a film and episode 1 alike', async () => {
    expect(await whereFor(null)).toEqual(filmOrFirst);
    expect(await whereFor(1)).toEqual(filmOrFirst);
  });

  it('keeps later episodes apart', async () => {
    expect(await whereFor(2)).toEqual({ movieId: 'm1', episodeNumber: 2 });
  });
});
