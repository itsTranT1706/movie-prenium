import { SaveSearchUseCase } from './save-search.use-case';

describe('SaveSearchUseCase', () => {
  const setup = (before: Date | null) => {
    const history = { remember: jest.fn(async () => before), countSearch: jest.fn(async () => undefined) };
    return { save: new SaveSearchUseCase(history as any), history };
  };
  const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000);

  it.each([
    ['the first time', null, 1],
    ['again a day later', hoursAgo(25), 1],
    ['again within the day', hoursAgo(1), 0],
  ])('counts a keyword %s: %s', async (_name, before, times) => {
    const { save, history } = setup(before);
    await save.execute('u1', { query: 'one piece' });
    expect(history.remember).toHaveBeenCalledWith('u1', 'one piece');
    expect(history.countSearch).toHaveBeenCalledTimes(times);
  });

  it('never suggests a description to others', async () => {
    const { save, history } = setup(null);
    await save.execute('u1', { query: 'phim về người cha tìm con', mode: 'smart' });
    expect(history.countSearch).not.toHaveBeenCalled();
  });
});
