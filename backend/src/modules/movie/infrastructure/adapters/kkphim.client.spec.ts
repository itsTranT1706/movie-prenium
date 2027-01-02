import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { KkphimClient } from './kkphim.client';

const TMDB = 'https://image.tmdb.org/t/p';

function client(data: unknown) {
  const http = { axiosRef: { get: async () => ({ data }) } } as unknown as HttpService;
  const config = { get: (_key: string, fallback: string) => fallback } as unknown as ConfigService;
  return new KkphimClient(http, config);
}

describe('KkphimClient.images', () => {
  it('gives the pictures at the size they have on TMDB, not a reduced copy', async () => {
    const kk = client({
      success: true,
      data: {
        image_sizes: {
          backdrop: { original: `${TMDB}/original`, w780: `${TMDB}/w780` },
          poster: { original: `${TMDB}/original`, w500: `${TMDB}/w500` },
        },
        images: [
          { type: 'backdrop', file_path: '/b.jpg' },
          { type: 'poster', file_path: '/p.jpg' },
        ],
      },
    });
    expect(await kk.images('digger')).toEqual({
      backdrops: [`${TMDB}/original/b.jpg`],
      posters: [`${TMDB}/original/p.jpg`],
    });
  });
});
