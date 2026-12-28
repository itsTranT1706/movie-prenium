import { ImageStore, keyFor, galleryKeyFor } from './images';

const mk = (over: Partial<{ existing: Set<string>; img: Buffer | null; dryRun: boolean }> = {}) => {
  const put = jest.fn(async (_k: string, _b: Buffer, _c: string) => {});
  const download = jest.fn(async (_u: string) => (over.img === undefined ? Buffer.from('img') : over.img));
  const store = { exists: jest.fn(async (k: string) => (over.existing ?? new Set()).has(k)), put };
  const s = new ImageStore({
    store,
    download,
    toWebp: async (b) => Buffer.concat([Buffer.from('W'), b]),
    dryRun: over.dryRun ?? false,
  });
  return { s, put, download, store };
};

describe('keys', () => {
  it('derives folders from the kind', () => {
    expect(keyFor('logo', 'x')).toBe('movies/logo/x.webp');
    expect(keyFor('poster', 'x')).toBe('movies/poster/x.webp');
    expect(galleryKeyFor('backdrop', 'x', 2)).toBe('movies/gallery/backdrop/x/2.webp');
  });
});

describe('ImageStore.upload resilience', () => {
  it('a download that throws or times out only skips that image (returns null)', async () => {
    const put = jest.fn(async (_k: string, _b: Buffer, _c: string) => {});
    const s = new ImageStore({
      store: { exists: async () => false, put },
      download: async () => {
        throw new Error('ETIMEDOUT');
      },
      toWebp: async (b) => b,
      dryRun: false,
    });
    expect(await s.upload('k', 'u')).toBeNull();
    expect(put).not.toHaveBeenCalled();
  });
});

describe('ImageStore.upload', () => {
  it('downloads, converts and uploads, returning the key', async () => {
    const { s, put } = mk();
    expect(await s.upload('movies/logo/x.webp', 'https://img/x.png')).toBe('movies/logo/x.webp');
    expect(put).toHaveBeenCalledWith('movies/logo/x.webp', Buffer.from('Wimg'), 'image/webp');
  });
  it('skips when the key already exists', async () => {
    const { s, put, download } = mk({ existing: new Set(['k']) });
    expect(await s.upload('k', 'u')).toBe('k');
    expect(put).not.toHaveBeenCalled();
    expect(download).not.toHaveBeenCalled();
  });
  it('returns null and uploads nothing when the source is not a usable image', async () => {
    const { s, put } = mk({ img: null });
    expect(await s.upload('k', 'u')).toBeNull();
    expect(put).not.toHaveBeenCalled();
  });
  it('dry-run neither downloads nor uploads', async () => {
    const { s, put, download } = mk({ dryRun: true });
    expect(await s.upload('k', 'u')).toBe('k');
    expect(put).not.toHaveBeenCalled();
    expect(download).not.toHaveBeenCalled();
  });
});
