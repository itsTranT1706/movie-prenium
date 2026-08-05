import { registerAs } from '@nestjs/config';

export default registerAs('b2', () => ({
  endpoint: process.env.B2_ENDPOINT || 'https://s3.us-west-004.backblazeb2.com',
  region: process.env.B2_REGION || 'us-west-004',
  accessKeyId: process.env.B2_ACCESS_KEY_ID,
  secretAccessKey: process.env.B2_SECRET_ACCESS_KEY,
  bucket: process.env.B2_BUCKET || 'phephim',
  publicUrl: process.env.B2_PUBLIC_URL || '',
}));
