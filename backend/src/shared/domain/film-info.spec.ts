import { toFilmInfo } from './film-info';

describe('toFilmInfo', () => {
  it('keeps what is known', () => {
    const info = { ageRating: 'PG-13', imdbRating: 8.4, imdbVotes: 797737, rottenTomatoes: 92, metacritic: 79 };
    expect(
      toFilmInfo({
        ...info,
        awards: null,
        tagline: '  ',
        studios: [
          { name: 'Legendary', logoPath: '/a1.png' },
          { name: 'HBO', logoPath: '//evil.test/x.png' },
          5,
          null,
          {},
        ],
        audio: ['Tiếng Anh', 7],
        quality: '4K',
        extra: 1,
      }),
    ).toEqual({
      ...info,
      studios: [{ name: 'Legendary', logoPath: '/a1.png' }, { name: 'HBO' }],
      audio: ['Tiếng Anh'],
      quality: '4K',
    });
  });

  it('keeps a score of 0 percent', () => expect(toFilmInfo({ rottenTomatoes: 0 })).toEqual({ rottenTomatoes: 0 }));

  it('is null when nothing is known or the value is not an object', () => {
    for (const raw of [undefined, null, 'x', [], {}, { imdbRating: 'N/A', rottenTomatoes: 400, studios: [] }]) {
      expect(toFilmInfo(raw)).toBeNull();
    }
  });

  it('leaves out a quality it does not know', () => {
    expect(toFilmInfo({ quality: '1080p' })).toBeNull();
  });
});
