import { MOVIE_VECTORS, MovieVectorsPort } from '@/modules/movie/domain';
import { TestApp, TestUser } from './support/app';

const SIZE = 768;
/** A vector [degrees] away from the first axis. */
const at = (degrees: number) => {
  const vector = new Array<number>(SIZE).fill(0);
  vector[0] = Math.cos((degrees * Math.PI) / 180);
  vector[1] = Math.sin((degrees * Math.PI) / 180);
  return vector;
};

describe('how well a movie fits the viewer', () => {
  let app: TestApp;
  let fan: TestUser;
  let hostedId: string;

  const embed = (id: string, degrees: number) =>
    app.prisma
      .$executeRaw`UPDATE public.movies SET "embedding_768" = ${JSON.stringify(at(degrees))}::vector WHERE id = ${id}`;
  const setTaste = (user: TestUser, degrees: number) =>
    app.prisma
      .$executeRaw`UPDATE public.users SET "userEmbedding" = ${JSON.stringify(at(degrees))}::vector WHERE id = ${user.id}`;
  const match = async (user: TestUser, movie: string) =>
    ((await user.get(`/recommendations/match/${movie}`).expect(200)).body as { data: unknown }).data;

  beforeAll(async () => {
    app = await TestApp.start();
    fan = await app.user('PRO');
    for (let i = 0; i < 60; i++) await embed((await app.movie(`kho-${i}`)).id, 20 + i);

    const sciFi = { genres: ['Viễn Tưởng'], castNames: ['Zendaya'] };
    for (let i = 0; i < 5; i++) {
      const { id } = await app.movie(`da-xem-${i}`, { title: `Đã xem ${i}`, ...sciFi });
      await embed(id, 5 + i);
      const of = { userId: fan.id, movieId: id };
      if (i === 0) await app.prisma.favorite.create({ data: of });
      else await app.prisma.watchHistory.create({ data: { ...of, completed: true } });
    }
    const poor = await app.movie('do', { title: 'Phim dở', directors: ['Đạo diễn X'], ...sciFi });
    await app.prisma.watchHistory.create({ data: { userId: fan.id, movieId: poor.id, completed: true } });
    await app.prisma.movieReaction.create({ data: { userId: fan.id, movieId: poor.id, reaction: 'MEH', score: 1 } });
    await setTaste(fan, 0);

    // Only our own server has it: its vector is in the vector store, not in the database.
    const hosted = await app.movie('dune', { ...sciFi, directors: ['Đạo diễn X'], exclusiveOnly: true });
    hostedId = hosted.id;
    await app.prisma.exclusiveMovie.create({ data: { cmsMovieId: 'cms-dune', movieId: hostedId } });
    await app.nest.get<MovieVectorsPort>(MOVIE_VECTORS).upsertPoints([{ id: hostedId, vector: at(4) }]);
    await new Promise((r) => setTimeout(r, 300));
  });
  afterAll(() => app.stop());

  it('gives a score with reasons from the history, by id and by slug', async () => {
    const expected = {
      score: 99,
      reasons: [
        'Bạn thường xem phim Viễn Tưởng',
        'Có Zendaya, diễn viên trong 5 phim bạn đã xem hoặc yêu thích',
        'Tương đồng với Đã xem 0 bạn yêu thích',
      ],
    };
    expect(await match(fan, hostedId)).toEqual(expected);
    expect(await match(fan, 'dune')).toEqual(expected);
  });

  it('is silent about a movie that does not fit, is unknown or is switched off', async () => {
    expect(await match(fan, 'kho-59')).toBeNull();
    expect(await match(fan, 'khong-co')).toBeNull();
    await app.prisma.exclusiveMovie.update({ where: { movieId: hostedId }, data: { isActive: false } });
    expect(await match(fan, 'dune')).toBeNull();
    await app.prisma.exclusiveMovie.update({ where: { movieId: hostedId }, data: { isActive: true } });
  });

  it('is silent to someone it knows too little about, and closed to FREE accounts', async () => {
    const newcomer = await app.user('PRO');
    expect(await match(newcomer, 'dune')).toBeNull();
    await setTaste(newcomer, 0);
    expect(await match(newcomer, 'dune')).toBeNull();
    await (await app.user('FREE')).get('/recommendations/match/dune').expect(404);
  });
});
