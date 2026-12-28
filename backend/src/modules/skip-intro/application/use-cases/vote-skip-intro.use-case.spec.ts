import { VoteSkipIntroUseCase } from './vote-skip-intro.use-case';

describe('VoteSkipIntroUseCase', () => {
  const setup = (lead: number | null, entry: object | null = { status: 'PENDING', contributorId: 'author' }) => {
    const entries = { findById: async () => entry, vote: jest.fn(async () => lead), update: jest.fn() };
    return { vote: new VoteSkipIntroUseCase(entries as any), entries };
  };

  it('approves once enough more people are for it than against it', async () => {
    const { vote, entries } = setup(3);
    expect((await vote.execute('i', 'u', 'UPVOTE')).value).toEqual({ status: 'APPROVED' });
    expect(entries.update).toHaveBeenCalledWith('i', { status: 'APPROVED' });
    expect((await setup(2).vote.execute('i', 'u', 'UPVOTE')).value).toEqual({ status: 'PENDING' });
  });

  it.each([
    ['their own contribution', setup(1), 'author'],
    ['a second time', setup(null), 'u'],
    ['one that was decided', setup(1, { status: 'REJECTED', contributorId: null }), 'u'],
    ['one that is gone', setup(1, null), 'u'],
  ])('does not let anyone vote on %s', async (_name, { vote, entries }, userId) => {
    expect((await vote.execute('i', userId, 'UPVOTE')).isFailure).toBe(true);
    expect(entries.update).not.toHaveBeenCalled();
  });
});
