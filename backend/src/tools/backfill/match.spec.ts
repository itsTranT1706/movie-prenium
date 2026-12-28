import { verifySameTitle, selectByName, castOverlap, KkRef, TmdbRef } from './match';

const kk = (o: Partial<KkRef> = {}): KkRef => ({
  type: 'movie',
  tmdbId: '1',
  imdbId: null,
  originName: 'The End of Oak Street',
  year: 2026,
  actors: [],
  ...o,
});
const tm = (o: Partial<TmdbRef> = {}): TmdbRef => ({
  id: 1,
  type: 'movie',
  titles: ['The End of Oak Street'],
  year: 2026,
  seasonYears: [],
  imdbId: null,
  ...o,
});

describe('verifySameTitle', () => {
  it('rejects a type mismatch even when everything else matches', () => {
    expect(verifySameTitle(kk({ type: 'tv' }), tm({ type: 'movie' }))).toBe(false);
  });
  it('accepts when imdb ids are equal regardless of title/year', () => {
    expect(verifySameTitle(kk({ imdbId: 'tt1', originName: 'zzz', year: 1990 }), tm({ imdbId: 'tt1' }))).toBe(true);
  });
  it('rejects when imdb ids differ', () => {
    expect(verifySameTitle(kk({ imdbId: 'tt1' }), tm({ imdbId: 'tt2' }))).toBe(false);
  });
  it('accepts a movie on year within ±1 or on title match', () => {
    expect(verifySameTitle(kk(), tm({ titles: ['Other'], year: 2025 }))).toBe(true);
    expect(verifySameTitle(kk({ year: 2020 }), tm())).toBe(true);
    expect(verifySameTitle(kk({ year: 2020, originName: 'Nope' }), tm({ titles: ['Other'] }))).toBe(false);
  });
  it('accepts a series season entry whose show started earlier', () => {
    expect(
      verifySameTitle(
        kk({ type: 'tv', originName: 'Line of Duty (Season 4)', year: 2017 }),
        tm({ type: 'tv', titles: ['Line of Duty'], year: 2012, seasonYears: [2012, 2014, 2016, 2017] }),
      ),
    ).toBe(true);
  });
  it('accepts a title that contains the other after normalisation', () => {
    expect(
      verifySameTitle(
        kk({ originName: 'Sorry, I Love You', year: 2004, type: 'tv' }),
        tm({ type: 'tv', titles: ["I'm Sorry, I Love You"], year: 2004 }),
      ),
    ).toBe(true);
  });
});

describe('verifySameTitle strictness (review I5)', () => {
  it('rejects a series that merely started earlier but shares neither season year nor title', () => {
    expect(
      verifySameTitle(
        kk({ type: 'tv', originName: 'Some Show', year: 2020 }),
        tm({ type: 'tv', titles: ['A Different Show'], year: 2005, seasonYears: [2005, 2006] }),
      ),
    ).toBe(false);
  });
  it('accepts a series whose title matches even when the years are far apart', () => {
    expect(
      verifySameTitle(
        kk({ type: 'tv', originName: 'Line of Duty', year: 2020 }),
        tm({ type: 'tv', titles: ['Line of Duty'], year: 2012, seasonYears: [2012] }),
      ),
    ).toBe(true);
  });
  it('without a KKPhim type, year alone is not enough: a title (or imdb) match is required', () => {
    expect(
      verifySameTitle(kk({ type: null, originName: 'Zzz', year: 2026 }), tm({ titles: ['Other'], year: 2026 })),
    ).toBe(false);
    expect(verifySameTitle(kk({ type: null }), tm())).toBe(true);
  });
});

describe('selectByName', () => {
  const hit = (id: number, name: string, y: string, k: 'release_date' | 'first_air_date' = 'release_date') => ({
    id,
    title: name,
    original_title: name,
    [k]: `${y}-01-01`,
  });
  it('returns unique when exactly one candidate matches name and year', () => {
    expect(
      selectByName('Heat', 1995, 'movie', [hit(1, 'Heat', '1995'), hit(2, 'Heat', '1986'), hit(3, 'Other', '1995')]),
    ).toEqual({ status: 'unique', ids: [1] });
  });
  it('returns ambiguous for several', () => {
    expect(selectByName('Heat', 1995, 'movie', [hit(1, 'Heat', '1995'), hit(2, 'Heat', '1996')])).toEqual({
      status: 'ambiguous',
      ids: [1, 2],
    });
  });
  it('returns none when nothing matches', () => {
    expect(selectByName('Heat', 1995, 'movie', [hit(3, 'Other', '1995')])).toEqual({ status: 'none', ids: [] });
  });
  it('for series accepts a show that started up to the KKPhim year', () => {
    expect(
      selectByName('Line of Duty', 2017, 'tv', [
        { id: 9, name: 'Line of Duty', original_name: 'Line of Duty', first_air_date: '2012-06-26' },
      ]),
    ).toEqual({ status: 'unique', ids: [9] });
  });
});

describe('castOverlap', () => {
  it('counts accent-insensitive shared names', () => {
    expect(castOverlap(['Tom Hanks', 'Nguyễn Văn A', 'X'], ['tom hanks', 'Nguyen Van A', 'Y'])).toBe(2);
    expect(castOverlap([], ['a'])).toBe(0);
  });
});
