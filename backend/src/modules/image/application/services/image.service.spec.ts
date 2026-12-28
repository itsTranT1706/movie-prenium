import sharp from 'sharp';
import { HttpImageDownloader } from '../../infrastructure/adapters/http-image-downloader';
import { SharpImageConverter } from '../../infrastructure/adapters/sharp-image-converter';
import { ImageService } from './image.service';

const TMDB = 'https://image.tmdb.org/t/p/w185/p.jpg';

describe('ImageService', () => {
  let jpeg: Buffer;
  beforeAll(async () => {
    jpeg = await sharp({ create: { width: 4, height: 4, channels: 3, background: 'red' } })
      .jpeg()
      .toBuffer();
  });
  afterEach(() => jest.restoreAllMocks());

  interface Answer {
    exists?: boolean;
    status?: number;
    type?: string;
    body?: Buffer | Error;
  }
  const setup = ({ exists = false, status = 200, type = 'image/jpeg', body = jpeg }: Answer = {}) => {
    const storage = { exists: jest.fn(() => Promise.resolve(exists)), put: jest.fn(() => Promise.resolve('')) };
    const fetchMock = jest
      .spyOn(global, 'fetch')
      .mockImplementation(() =>
        body instanceof Error
          ? Promise.reject(body)
          : Promise.resolve(new Response(new Uint8Array(body), { status, headers: { 'content-type': type } })),
      );
    const service = new ImageService(storage as never, new SharpImageConverter(), new HttpImageDownloader());
    return { service, storage, fetchMock };
  };

  it('downloads a TMDB photo once and returns our path, not the link', async () => {
    const { service, storage } = setup();
    expect(await service.rehostActorPhoto(42, TMDB)).toBe('actors/42.webp');
    expect(storage.put).toHaveBeenCalledWith('actors/42.webp', expect.any(Buffer), 'image/webp');
  });

  it('reuses a file that is already stored', async () => {
    const { service, storage, fetchMock } = setup({ exists: true });
    expect(await service.rehostActorPhoto(42, TMDB)).toBe('actors/42.webp');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(storage.put).not.toHaveBeenCalled();
  });

  it.each([
    ['is missing', { status: 404 }],
    ['is a web page', { type: 'text/html' }],
    ['only claims to be an image', { body: Buffer.from('<html>') }],
    ['is larger than we are willing to hold', { body: Buffer.alloc(26 * 1024 * 1024) }],
    ['cannot be reached', { body: new Error('ETIMEDOUT') }],
  ])('returns null, never the TMDB link, when the photo %s', async (_name, response) => {
    const { service, storage } = setup(response);
    expect(await service.rehostActorPhoto(1, TMDB)).toBeNull();
    expect(storage.put).not.toHaveBeenCalled();
  });

  it('keeps a path of our own and an empty value as they are', async () => {
    const { service, fetchMock } = setup();
    expect(await service.rehostActorPhoto(1, 'actors/1.webp')).toBe('actors/1.webp');
    expect(await service.rehostActorPhoto(1, null)).toBeNull();
    expect(await service.processExternalImageUrl('movies/poster/a.webp', 'a', 'poster')).toBe('movies/poster/a.webp');
    expect(await service.processExternalImageUrl(null, 'a', 'poster')).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('copies a movie picture into the folder of its kind, or keeps the address', async () => {
    const url = 'https://phimimg.com/a.jpg';
    expect(await setup().service.processExternalImageUrl(url, 'phim', 'backdrop')).toBe('movies/backdrop/phim.webp');
    expect(await setup({ status: 500 }).service.processExternalImageUrl(url, 'phim', 'backdrop')).toBe(url);
    expect(await setup().service.processExternalImageUrl(url, undefined, 'backdrop')).toBe(url);
  });
});
