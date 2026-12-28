import { MANAGED_IMAGE_FOLDERS, ImageKind } from '@/shared/utils/image-path';

export const keyFor = (kind: ImageKind, slug: string) => `${MANAGED_IMAGE_FOLDERS[kind]}/${slug}.webp`;
export const galleryKeyFor = (kind: 'poster' | 'backdrop', slug: string, n: number) =>
  `movies/gallery/${kind}/${slug}/${n}.webp`;

export interface ObjectStore {
  exists(key: string): Promise<boolean>;
  put(key: string, body: Buffer, contentType: string): Promise<void>;
}
export type Downloader = (url: string) => Promise<Buffer | null>;

export class ImageStore {
  constructor(
    private readonly d: {
      store: ObjectStore;
      download: Downloader;
      toWebp: (b: Buffer) => Promise<Buffer>;
      dryRun: boolean;
    },
  ) {}

  async upload(key: string, sourceUrl: string): Promise<string | null> {
    if (this.d.dryRun) return key;
    if (await this.d.store.exists(key)) return key;
    let raw: Buffer | null;
    try {
      raw = await this.d.download(sourceUrl);
    } catch {
      return null;
    } // one bad image must not fail the whole movie
    if (!raw || raw.length === 0) return null;
    let webp: Buffer;
    try {
      webp = await this.d.toWebp(raw);
    } catch {
      return null;
    }
    await this.d.store.put(key, webp, 'image/webp');
    return key;
  }
}

// ---- production wiring (exercised by the dry-run/apply runs, not unit tests)
export const httpDownloader: Downloader = async (url) => {
  const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!r.ok || !(r.headers.get('content-type') ?? '').startsWith('image/')) return null;
  return Buffer.from(await r.arrayBuffer());
};

export async function sharpToWebp(buf: Buffer): Promise<Buffer> {
  const sharp = (await import('sharp')).default;
  return sharp(buf).webp({ quality: 80, effort: 4 }).toBuffer();
}

export async function s3ObjectStore(env: NodeJS.ProcessEnv): Promise<ObjectStore> {
  const { S3Client, PutObjectCommand, HeadObjectCommand } = await import('@aws-sdk/client-s3');
  const bucket = env.B2_BUCKET!;
  const s3 = new S3Client({
    region: env.B2_REGION,
    endpoint: env.B2_ENDPOINT,
    credentials: { accessKeyId: env.B2_ACCESS_KEY_ID!, secretAccessKey: env.B2_SECRET_ACCESS_KEY! },
  });
  return {
    async exists(key) {
      try {
        await s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
        return true;
      } catch {
        return false;
      }
    },
    async put(key, body, contentType) {
      await s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType }));
    },
  };
}
