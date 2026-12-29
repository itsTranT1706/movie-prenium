import type { ImageService } from '@/modules/image/application';
import { EpisodePictureService } from './episode-picture.service';

const FILE = '1a0ef880-6a4e-4a31-a80d-c15a79230764';
const URL = `https://cms.example/assets/${FILE}`;
const KEY = `movies/episode/${FILE}.webp`;

describe('EpisodePictureService', () => {
  const make = (rehostToKey: jest.Mock) => new EpisodePictureService({ rehostToKey } as unknown as ImageService);

  it('copies a picture once and gives our own path', async () => {
    const rehost = jest.fn().mockResolvedValue(KEY);
    const pictures = make(rehost);
    expect(await Promise.all([pictures.pathOf(URL), pictures.pathOf(URL)])).toEqual([KEY, KEY]);
    expect(rehost).toHaveBeenCalledTimes(1);
    expect(rehost).toHaveBeenCalledWith(URL, KEY);
  });

  it('has nothing for an episode without a picture or with an address that is not a CMS file', async () => {
    const rehost = jest.fn();
    const pictures = make(rehost);
    for (const url of [null, undefined, '', 'https://cms.example/assets/../x', 'https://x/a.jpg']) {
      expect(await pictures.pathOf(url)).toBeNull();
    }
    expect(rehost).not.toHaveBeenCalled();
  });

  it('does not keep a page waiting, and has the picture on the next visit', async () => {
    let done: (key: string) => void = () => {};
    const pictures = make(jest.fn(() => new Promise<string>((ok) => (done = ok))));
    expect(await pictures.pathOf(URL)).toBeNull();
    done(KEY);
    expect(await pictures.pathOf(URL)).toBe(KEY);
  });
});
