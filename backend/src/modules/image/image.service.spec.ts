jest.mock('uuid', () => ({ v4: () => 'uuid' }));
jest.mock('sharp', () => jest.fn(() => ({ webp: () => ({ toBuffer: async () => Buffer.from('webp') }) })));
jest.mock('../../shared/infrastructure/b2/b2.service', () => ({ B2Service: class {} }));
jest.mock('../../shared/infrastructure/prisma/prisma.service', () => ({ PrismaService: class {} }));

import { ImageService } from './image.service';

const TMDB = 'https://image.tmdb.org/t/p/w185/p.jpg';
const mk = (o: { exists?: boolean; status?: number; type?: string; fetchThrows?: boolean } = {}) => {
  const b2: any = { headExists: jest.fn(async () => !!o.exists), uploadFile: jest.fn(async () => 'x') };
  const fetchMock = jest.spyOn(global, 'fetch').mockImplementation((async () => {
    if (o.fetchThrows) throw new Error('ETIMEDOUT');
    return { ok: (o.status ?? 200) < 400, status: o.status ?? 200, headers: { get: () => o.type ?? 'image/jpeg' }, arrayBuffer: async () => new ArrayBuffer(4) };
  }) as any);
  return { svc: new ImageService(b2, {} as any), b2, fetchMock };
};
afterEach(() => jest.restoreAllMocks());

describe('ImageService.rehostActorPhoto', () => {
  it('downloads a TMDB photo once, stores it as WebP under actors/{id}.webp and returns that path (not the link)', async () => {
    const { svc, b2 } = mk();
    expect(await svc.rehostActorPhoto(42, TMDB)).toBe('actors/42.webp');
    expect(b2.uploadFile).toHaveBeenCalledWith('actors/42.webp', Buffer.from('webp'), 'image/webp');
  });
  it('reuses a file that is already stored (no download)', async () => {
    const { svc, b2, fetchMock } = mk({ exists: true });
    expect(await svc.rehostActorPhoto(42, TMDB)).toBe('actors/42.webp');
    expect(fetchMock).not.toHaveBeenCalled(); expect(b2.uploadFile).not.toHaveBeenCalled();
  });
  it('returns null (never the TMDB link) when the download fails, is not an image, or throws', async () => {
    expect(await mk({ status: 404 }).svc.rehostActorPhoto(1, TMDB)).toBeNull();
    expect(await mk({ type: 'text/html' }).svc.rehostActorPhoto(1, TMDB)).toBeNull();
    expect(await mk({ fetchThrows: true }).svc.rehostActorPhoto(1, TMDB)).toBeNull();
  });
  it('passes our own paths through and maps no photo to null', async () => {
    const { svc, fetchMock } = mk();
    expect(await svc.rehostActorPhoto(1, 'actors/1.webp')).toBe('actors/1.webp');
    expect(await svc.rehostActorPhoto(1, null)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
