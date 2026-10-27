import { GetMovieCastUseCase } from './get-movie-cast.use-case';

const stored = [
  { id: 1, name: 'Tom Hanks', originalName: 'Tom Hanks', character: 'Woody', profileUrl: 'actors/1.webp', order: 0, actorName: 'Tom Hanks' },
  { id: 2, name: 'Meg Ryan', originalName: 'Meg Ryan', character: 'Annie', profileUrl: null, order: 1, actorName: null },
];

const mk = (cast: any[] = stored) => {
  const reader: any = { getCast: jest.fn(async () => cast), find: jest.fn(), list: jest.fn(), findIdBySlug: jest.fn() };
  return { uc: new GetMovieCastUseCase(reader), reader };
};

describe('GetMovieCastUseCase', () => {
  it('maps reader cast to DTOs, keeping order and dropping actorName', async () => {
    const { uc, reader } = mk();
    const res = await uc.execute('some-slug');
    expect(res.isSuccess).toBe(true);
    expect(reader.getCast).toHaveBeenCalledWith('some-slug');
    expect(res.value).toEqual([
      { id: 1, name: 'Tom Hanks', originalName: 'Tom Hanks', character: 'Woody', profileUrl: 'actors/1.webp', order: 0 },
      { id: 2, name: 'Meg Ryan', originalName: 'Meg Ryan', character: 'Annie', profileUrl: null, order: 1 },
    ]);
    expect(res.value![0]).not.toHaveProperty('actorName');
  });

  it('returns an empty list when the reader has no cast', async () => {
    const { uc } = mk([]);
    const res = await uc.execute('nope');
    expect(res.isSuccess).toBe(true);
    expect(res.value).toEqual([]);
  });

  it('calls only getCast', async () => {
    const { uc, reader } = mk();
    await uc.execute('s');
    expect(reader.find).not.toHaveBeenCalled();
    expect(reader.list).not.toHaveBeenCalled();
    expect(reader.findIdBySlug).not.toHaveBeenCalled();
  });

  it('fails the result when the reader fails', async () => {
    const { uc, reader } = mk();
    reader.getCast.mockRejectedValueOnce(new Error('db down'));
    expect((await uc.execute('s')).isFailure).toBe(true);
  });
});
