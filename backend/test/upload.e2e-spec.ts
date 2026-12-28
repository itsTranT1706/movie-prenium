import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import request from 'supertest';
import sharp from 'sharp';
import { API, randomIp, TestApp, TestUser } from './support/app';

const picture = (width = 40, height = 20) => sharp({ create: { width, height, channels: 3, background: '#c02020' } });

describe('US1: image upload', () => {
  let app: TestApp;
  beforeAll(async () => {
    app = await TestApp.start();
  });
  afterAll(() => app.stop());

  const upload = (user: TestUser, file: Buffer, folder?: string, ip = randomIp()) => {
    const req = request(app.url)
      .post(`${API}/images/upload`)
      .set('Authorization', `Bearer ${user.token}`)
      .set('X-Forwarded-For', ip)
      .attach('image', file, { filename: 'a.png', contentType: 'image/png' });
    return folder === undefined ? req : req.field('folder', folder);
  };

  it('limits each account on its own, also behind one shared address', async () => {
    const [a, b] = await Promise.all([app.user(), app.user()]);
    const file = await picture().png().toBuffer();
    const ip = randomIp();
    for (let i = 0; i < 10; i++) await upload(a, file, undefined, ip).expect(200);
    const refused = await upload(a, file, undefined, ip).expect(429);
    expect(refused.body).toMatchObject({ success: false, code: 'RATE_LIMITED' });
    expect(Number(refused.get('Retry-After'))).toBeGreaterThan(0);
    await upload(b, file, undefined, ip).expect(200);
  });

  it('refuses a file that only claims to be an image', async () => {
    const res = await upload(await app.user(), Buffer.from('<?php echo 1; ?>')).expect(400);
    expect(res.body).toMatchObject({ code: 'IMAGE_INVALID' });
  });

  it('refuses an image whose body is damaged', async () => {
    const file = await picture(400, 400).jpeg().toBuffer();
    const res = await upload(await app.user(), file.subarray(0, 200)).expect(400);
    expect(res.body).toMatchObject({ code: 'IMAGE_INVALID' });
  });

  it.each(['../secrets', 'a/b', 'khac', 'constructor', ''])('refuses the folder %j', async (folder) => {
    const res = await upload(await app.user(), await picture().png().toBuffer(), folder).expect(400);
    expect(res.body).toMatchObject({ code: 'UPLOAD_FOLDER_INVALID' });
  });

  it.each(['comments', 'chat'])('lets every account send a picture to %s, as the web does', async (folder) => {
    const res = await upload(await app.user(), await picture().png().toBuffer(), folder).expect(200);
    expect((res.body as { data: { url: string } }).data.url).toContain(`/images/${folder}/`);
  });

  it('keeps editorial folders for admins', async () => {
    const file = await picture().png().toBuffer();
    const res = await upload(await app.user('PRO'), file, 'banners').expect(403);
    expect(res.body).toMatchObject({ code: 'UPLOAD_FOLDER_FORBIDDEN' });
    await upload(await app.user('ADMIN'), file, 'banners').expect(200);
  });

  it('refuses more than 10 MiB', async () => {
    await upload(await app.user(), Buffer.alloc(10 * 1024 * 1024 + 1)).expect(413);
  });

  it('stores a new WebP without metadata, turned the right way up', async () => {
    const file = await picture(40, 20)
      .withMetadata({ orientation: 6 })
      .withExif({ IFD0: { Copyright: 'vi-tri-bi-mat' } })
      .jpeg()
      .toBuffer();
    const res = await upload(await app.user(), file, 'avatars').expect(200);
    const { url } = (res.body as { data: { url: string } }).data;
    expect(url).toMatch(/\/images\/avatars\/[0-9a-f-]{36}\.webp$/);

    const s3 = new S3Client({
      endpoint: process.env.B2_ENDPOINT,
      region: process.env.B2_REGION,
      forcePathStyle: true,
      credentials: { accessKeyId: process.env.B2_ACCESS_KEY_ID!, secretAccessKey: process.env.B2_SECRET_ACCESS_KEY! },
    });
    const object = await s3.send(
      new GetObjectCommand({ Bucket: process.env.B2_BUCKET, Key: url.split('/phephim/')[1] }),
    );
    const stored = Buffer.from(await object.Body!.transformToByteArray());
    const meta = await sharp(stored).metadata();
    expect(meta).toMatchObject({ format: 'webp', width: 20, height: 40 });
    expect(meta.exif).toBeUndefined();
    expect(stored.includes('vi-tri-bi-mat')).toBe(false);
  });

  it('needs an account', async () => {
    await request(app.url).post(`${API}/images/upload`).set('X-Forwarded-For', randomIp()).expect(401);
  });
});
