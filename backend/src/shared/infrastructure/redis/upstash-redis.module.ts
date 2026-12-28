import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from '@upstash/redis';
import { CACHE } from '@/shared/ports';
import { RedisCache } from './redis-cache';
import { UPSTASH_REDIS_CLIENT } from './upstash-redis.token';

export * from './upstash-redis.token';

@Global()
@Module({
  providers: [
    {
      provide: UPSTASH_REDIS_CLIENT,
      useFactory: (config: ConfigService) =>
        new Redis({
          url: config.getOrThrow<string>('UPSTASH_REDIS_REST_URL'),
          token: config.getOrThrow<string>('UPSTASH_REDIS_REST_TOKEN'),
        }),
      inject: [ConfigService],
    },
    { provide: CACHE, useClass: RedisCache },
  ],
  exports: [UPSTASH_REDIS_CLIENT, CACHE],
})
export class UpstashRedisModule {}
