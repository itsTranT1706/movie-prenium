import { FilterMoviesUseCase } from './filter-movies.use-case';

const mk = (page: any = { items: [], total: 0, page: 1, totalPages: 1 }) => {
  const reader: any = { list: jest.fn(async () => page) };
  return { uc: new FilterMoviesUseCase(reader), reader };
};

describe('FilterMoviesUseCase (maps to the catalog reader)', () => {
  it('maps every filter 1:1 and search to text', async () => {
    const { uc, reader } = mk();
    await uc.execute({ search: 'tham tu', genres: ['hanh-dong'], countries: ['han-quoc'], type: 'phim-bo', yearFrom: 2020, yearTo: 2024, languages: ['vietsub'], page: 3, limit: 10 });
    expect(reader.list).toHaveBeenCalledWith({
      text: 'tham tu', genres: ['hanh-dong'], countries: ['han-quoc'], type: 'phim-bo', yearFrom: 2020, yearTo: 2024, languages: ['vietsub'], page: 3, limit: 10,
    });
  });

  it('defaults to page 1 and limit 18', async () => {
    const { uc, reader } = mk();
    await uc.execute({});
    expect(reader.list).toHaveBeenCalledWith(expect.objectContaining({ page: 1, limit: 18 }));
  });

  it('returns the reader page as movies/total/page/totalPages', async () => {
    const movie: any = { id: 'm1' };
    const { uc } = mk({ items: [movie], total: 45, page: 2, totalPages: 3 });
    const r = await uc.execute({ page: 2, limit: 18 });
    expect(r.isSuccess).toBe(true);
    expect(r.value).toEqual({ movies: [movie], total: 45, page: 2, totalPages: 3 });
  });

  it('fails the result when the reader fails', async () => {
    const reader: any = { list: jest.fn(async () => { throw new Error('db down'); }) };
    const r = await new FilterMoviesUseCase(reader).execute({});
    expect(r.isFailure).toBe(true);
  });
});
