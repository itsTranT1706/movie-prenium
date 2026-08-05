import { S3Client } from '@aws-sdk/client-s3';
import { Provider } from '@nestjs/common';

export const B2_PROVIDER = 'B2_CLIENT';

export const B2Provider: Provider = {
  provide: B2_PROVIDER,
  useFactory: () => {
    return new S3Client({
      endpoint: process.env.B2_ENDPOINT || 'https://s3.us-west-004.backblazeb2.com',
      region: process.env.B2_REGION || 'us-west-004',
      credentials: {
        accessKeyId: process.env.B2_ACCESS_KEY_ID!,
        secretAccessKey: process.env.B2_SECRET_ACCESS_KEY!,
      },
      forcePathStyle: true,
    });
  },
};
