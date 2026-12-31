import { toCmsRelease } from './cms-release';

const item = {
  key: 'tv:7:2:4',
  titleKey: 'tv:7',
  kind: 'episode',
  date: '2027-01-02',
  time: '20:00',
  slug: 'phan-2',
  tmdbId: 7,
  tmdbType: 'tv',
  title: ' Phim ',
  season: 2,
  episode: 4,
  lastEpisode: 5,
  backdropUrl: 'https://x.test/a.jpg',
  genres: ['Hài', 3],
};

describe('toCmsRelease', () => {
  it('reads an item of the CMS', () => {
    expect(toCmsRelease(item)).toEqual({
      id: 'tv:7:2:4',
      titleKey: 'tv:7',
      kind: 'episode',
      date: '2027-01-02',
      time: '20:00',
      title: 'Phim',
      originalTitle: null,
      season: 2,
      episode: 4,
      lastEpisode: 5,
      episodeName: null,
      posterUrl: null,
      backdropUrl: 'https://x.test/a.jpg',
      genres: ['Hài'],
      slug: 'phan-2',
      tmdbId: '7',
      mediaType: 'TV',
    });
  });

  it('drops what cannot be shown, and only the detail when a detail is wrong', () => {
    const broken = [null, 'x', { ...item, key: '' }, { ...item, title: null }, { ...item, kind: 'x' }];
    const wrongDays = ['02/01/2027', '2027-13-45', undefined].map((date) => ({ ...item, date }));
    for (const value of [...broken, ...wrongDays, { ...item, episode: null }]) expect(toCmsRelease(value)).toBeNull();
    expect(toCmsRelease({ ...item, time: '25:00', backdropUrl: 'javascript:alert(1)' })).toMatchObject({
      time: null,
      backdropUrl: null,
    });
  });
});
