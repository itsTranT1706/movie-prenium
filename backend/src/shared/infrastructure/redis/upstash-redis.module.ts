import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from '@upstash/redis';

export const UPSTASH_REDIS_CLIENT = 'UPSTASH_REDIS_CLIENT';

@Global()
@Module({
  providers: [
    {
      provide: UPSTASH_REDIS_CLIENT,
      useFactory: (configService: ConfigService) => {
        const url = configService.get<string>('UPSTASH_REDIS_REST_URL');
        const token = configService.get<string>('UPSTASH_REDIS_REST_TOKEN');

        if (!url || !token) {
          throw new Error(
            'Upstash Redis credentials are not configured in environment variables',
          );
        }

        return new Redis({
          url,
          token,
        });
      },
      inject: [ConfigService],
    },
  ],
  exports: [UPSTASH_REDIS_CLIENT],
})
export class UpstashRedisModule {}
