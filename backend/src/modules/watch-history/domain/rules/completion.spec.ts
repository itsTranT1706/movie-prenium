import { isFinished } from './completion';

const film = { mediaType: 'MOVIE', status: null } as const;
const show = (status: string) => ({ mediaType: 'TV', status }) as const;
const at = (watchedTime: number, episodeNumber: number | null = null) => ({
  watchedTime,
  duration: 100,
  episodeNumber,
});

describe('isFinished', () => {
  it.each([
    ['a film before its credits', at(92), film, null, false],
    ['a film at its credits', at(93), film, null, true],
    ['the last episode of a show that has ended', at(95, 12), show('complete'), 'Tập 12', true],
    ['an earlier episode', at(95, 11), show('complete'), 'Tập 12', false],
    ['the newest episode of a show that goes on', at(95, 12), show('ongoing'), 'Tập 12', false],
    ['a show marked as ended in the episode text', at(95, 24), show('ongoing'), 'Hoàn Tất (24/24)', true],
    ['a show we know nothing about', at(95, 1), show('complete'), null, false],
  ])('%s', (_name, progress, movie, latest, expected) => {
    expect(isFinished(progress, { ...movie, latestEpisode: latest })).toBe(expected);
  });
});
