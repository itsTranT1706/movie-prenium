import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';

jest.mock('uuid', () => ({ v4: () => 'test-id' }));

import { ImageController } from './image.controller';
import { ImageService } from './image.service';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

describe('POST /images/upload', () => {
  let app: INestApplication;
  const uploadImage = jest.fn(async () => 'images/general/x.webp');

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [ImageController],
      providers: [{ provide: ImageService, useValue: { uploadImage } }],
    }).compile();
    app = module.createNestApplication();
    await app.init();
  });
  afterAll(() => app.close());
  beforeEach(() => uploadImage.mockClear());

  const upload = (file: Buffer) =>
    request(app.getHttpServer()).post('/images/upload').attach('image', file, { filename: 'a.png', contentType: 'image/png' });

  it('cuts off a file over 10 MB with 413', async () => {
    await upload(Buffer.concat([PNG, Buffer.alloc(11 * 1024 * 1024)])).expect(413);
    expect(uploadImage).not.toHaveBeenCalled();
  });

  // Called directly: the file type check loads an ES module, which Jest cannot do.
  it('only accepts a plain folder name', async () => {
    const controller = app.get(ImageController);
    await expect(controller.uploadImage({} as any, '../movies/poster')).rejects.toThrow('Invalid folder');
    await controller.uploadImage({} as any, 'notifications');
    expect(uploadImage).toHaveBeenCalledWith({}, 'notifications');
  });
});
