import { registerAs } from '@nestjs/config';

export default registerAs('kkphim', () => ({
  baseUrl: 'https://phimapi.com',
  cdnImageUrl: 'https://phimimg.com',
}));
