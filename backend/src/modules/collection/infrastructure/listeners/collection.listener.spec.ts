import { MovieSavedEvent } from '@/shared/domain/events/movie.events';
import { CollectionListener } from './collection.listener';

describe('CollectionListener', () => {
  it('files a movie the first time it is stored, and not again', async () => {
    const execute = jest.fn(() => Promise.resolve());
    const listener = new CollectionListener({ execute } as never);
    await listener.onMovieSaved(new MovieSavedEvent('m1', true));
    await listener.onMovieSaved(new MovieSavedEvent('m2', false));
    expect(execute.mock.calls).toEqual([['m1']]);
  });
});
